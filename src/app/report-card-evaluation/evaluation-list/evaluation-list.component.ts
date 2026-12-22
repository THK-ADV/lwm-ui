import {Component, computed, DestroyRef, effect, inject, input, output, signal, viewChild} from '@angular/core'
import {rxResource, takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MatButton, MatIconButton} from '@angular/material/button'
import {MatChipListbox, MatChipOption} from '@angular/material/chips'
import {MatDialog} from '@angular/material/dialog'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatIcon} from '@angular/material/icon'
import {MatInput} from '@angular/material/input'
import {MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger} from '@angular/material/menu'
import {MatPaginator} from '@angular/material/paginator'
import {MatSort, MatSortHeader} from '@angular/material/sort'
import {
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatNoDataRow,
    MatRow,
    MatRowDef,
    MatTable,
    MatTableDataSource
} from '@angular/material/table'
import {MatTooltip} from '@angular/material/tooltip'
import {Router} from '@angular/router'
import {catchError, concatMap, EMPTY, Observable, Subject, switchMap, tap} from 'rxjs'
import {LabworkAtom} from '../../models/labwork.model'
import {EvaluationResult} from '../../models/report-card-evaluation'
import {UserContext} from '../../security/user-context'
import {AlertService} from '../../services/alert.service'
import {LoadingService} from '../../services/loading.service'
import {ReportCardEntryService} from '../../services/report-card-entry.service'
import {ReportCardEvaluationService} from '../../services/report-card-evaluation.service'
import {fullUserName} from '../../utils/component.utils'
import {germanPaginator} from '../../utils/german-paginator'
import {format} from '../../utils/lwmdate-adapter'
import {nestedObjectSortingDataAccessor} from '../../utils/sort'
import {initiateDownloadWithDefaultFilenameSuffix} from '../../xls-download/xls-download'
import {EvaluateDialogComponent} from '../evaluate-dialog/evaluate-dialog.component'

type Status = 'passed' | 'failed' | 'open'

const statuses: Record<Status, {label: string; icon: string}> = {
    passed: {label: 'Bestanden', icon: 'check_circle'},
    failed: {label: 'Nicht bestanden', icon: 'cancel'},
    open: {label: 'Noch kein Ergebnis', icon: 'radio_button_unchecked'}
}

const statusOf = ({passed}: EvaluationResult): Status => (passed === null ? 'open' : passed ? 'passed' : 'failed')

const dateOf = ({lastModified}: EvaluationResult) => (lastModified ? format(lastModified, 'dd.MM.yyyy - HH:mm') : '')

// Covers everything a row shows.
const searchText = (result: EvaluationResult) =>
    [
        result.student.campusId,
        fullUserName(result.student),
        statuses[statusOf(result)].label,
        result.explicit ? 'manuell entschieden' : '',
        dateOf(result)
    ]
        .join(' ')
        .toLowerCase()

@Component({
    selector: 'lwm-evaluation-list',
    templateUrl: './evaluation-list.component.html',
    styleUrls: ['./evaluation-list.component.scss'],
    providers: [germanPaginator],
    imports: [
        MatButton,
        MatCell,
        MatCellDef,
        MatChipListbox,
        MatChipOption,
        MatColumnDef,
        MatFormField,
        MatHeaderCell,
        MatHeaderCellDef,
        MatHeaderRow,
        MatHeaderRowDef,
        MatIcon,
        MatIconButton,
        MatInput,
        MatLabel,
        MatMenu,
        MatMenuContent,
        MatMenuItem,
        MatMenuTrigger,
        MatNoDataRow,
        MatPaginator,
        MatRow,
        MatRowDef,
        MatSort,
        MatSortHeader,
        MatTable,
        MatTooltip
    ]
})
export class EvaluationListComponent {
    private readonly service = inject(ReportCardEvaluationService)
    private readonly reportCardService = inject(ReportCardEntryService)
    private readonly loading = inject(LoadingService)
    private readonly alertService = inject(AlertService)
    private readonly user = inject(UserContext)
    private readonly router = inject(Router)
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<LabworkAtom>()
    readonly hasPermission = input.required<boolean>()
    readonly editRules = output<void>()

    readonly results = rxResource({
        params: this.labwork,
        stream: ({params: {course, id}}) => this.service.getAll(course.id, id)
    })
    readonly counts = computed(() => {
        const counts: Record<Status, number> = {passed: 0, failed: 0, open: 0}
        if (this.results.hasValue()) this.results.value().forEach(result => counts[statusOf(result)]++)
        return counts
    })
    /** Only those who passed are reported to the examination office. */
    readonly nothingToReport = computed(() => this.results.hasValue() && !this.counts().passed)

    readonly status = signal<Status | undefined>(undefined)
    readonly search = signal('')
    readonly rows = computed(() => {
        if (!this.results.hasValue()) return []
        const status = this.status()
        const search = this.search().trim().toLowerCase()
        return this.results
            .value()
            .filter(result => (!status || status === statusOf(result)) && searchText(result).includes(search))
    })

    private readonly sort = viewChild(MatSort)
    private readonly paginator = viewChild(MatPaginator)
    readonly dataSource = new MatTableDataSource<EvaluationResult>()
    readonly displayedColumns = computed(() => {
        const columns = ['student.campusId', 'student.lastname', 'student.firstname', 'passed', 'lastModified']
        return this.hasPermission() ? [...columns, 'action'] : columns
    })
    readonly pageSizeOptions = [25, 50, 100]

    readonly statuses = statuses
    readonly allStatuses: Status[] = ['passed', 'failed', 'open']
    readonly statusOf = statusOf
    readonly dateOf = dateOf

    // Every response contains all results, so the last one has to belong to the last write.
    private readonly writes = new Subject<Observable<EvaluationResult[]>>()

    constructor() {
        this.dataSource.sortingDataAccessor = nestedObjectSortingDataAccessor
        effect(() => {
            this.dataSource.sort = this.sort() ?? null
            this.dataSource.paginator = this.paginator() ?? null
        })
        effect(() => (this.dataSource.data = this.rows()))

        // Leaving the page does not cancel writes.
        this.writes
            .pipe(
                concatMap(write =>
                    write.pipe(
                        this.loading.withSpinning(),
                        catchError(() => EMPTY)
                    )
                )
            )
            .subscribe(results => this.results.set(results))
    }

    trackByStudent = (_: number, {student}: EvaluationResult) => student.id

    isOwn = ({student}: EvaluationResult) => student.id === this.user.currentUser()?.id

    filter(status: Status | undefined, search: string) {
        this.status.set(status)
        this.search.set(search)
        this.paginator()?.firstPage()
    }

    openReportCard = ({student}: EvaluationResult) => this.router.navigate(['students', student.id])

    evaluate() {
        const {course, id} = this.labwork()
        EvaluateDialogComponent.instance(this.dialog, this.labwork())
            .afterClosed()
            .subscribe(decision => {
                if (decision === 'editRules') this.editRules.emit()
                else if (decision) {
                    const {labworks, rules, overwrite} = decision
                    const evaluated = labworks.length === 1 ? '1 Praktikum' : `${labworks.length} Praktika`
                    this.writes.next(
                        this.service.evaluate(course.id, labworks, rules, overwrite).pipe(
                            tap(({passed, failed}) =>
                                this.alertService.reportSuccess(
                                    `${evaluated} ausgewertet: ${passed} von ${passed + failed} bestanden.`
                                )
                            ),
                            switchMap(() =>
                                this.service.getAll(course.id, id).pipe(
                                    // Without the new results, the resource must not go on showing the old ones.
                                    catchError(() => {
                                        this.results.reload()
                                        return EMPTY
                                    })
                                )
                            )
                        )
                    )
                }
            })
    }

    decide({student}: EvaluationResult, passed: boolean) {
        const {course, id} = this.labwork()
        this.writes.next(this.service.decide(course.id, id, student.id, passed))
    }

    withdraw({student}: EvaluationResult) {
        const {course, id} = this.labwork()
        this.writes.next(this.service.withdraw(course.id, id, student.id))
    }

    downloadGraduates = () => this.download('Absolventen', this.service.download)

    downloadSums = () => this.download('Notenhefte', this.reportCardService.download)

    downloadReportCards = () => this.download('Notenhefte', this.reportCardService.downloadCsv, 'csv')

    private download(
        prefix: string,
        request: (course: string, labwork: string) => Observable<Blob>,
        extension?: 'csv'
    ) {
        const labwork = this.labwork()
        request(labwork.course.id, labwork.id)
            .pipe(
                this.loading.withSpinning(),
                takeUntilDestroyed(this.destroyRef),
                catchError(() => EMPTY)
            )
            .subscribe(blob => initiateDownloadWithDefaultFilenameSuffix(prefix, labwork, blob, extension))
    }
}
