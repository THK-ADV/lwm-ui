import {Component, DestroyRef, OnInit, inject, input, signal, viewChild, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {TableHeaderColumn} from '../../abstract-crud/abstract-crud.component'
import {Observable} from 'rxjs'
import {explicitEvaluationKind, ReportCardEvaluationAtom} from '../../models/report-card-evaluation'
import {ReportCardEvaluationService} from '../../services/report-card-evaluation.service'
import {format} from '../../utils/lwmdate-adapter'
import {map, tap} from 'rxjs/operators'
import {LoadingService, withSpinning} from '../../services/loading.service'
import {groupBy, mapMap} from '../../utils/group-by'
import {count, isEmpty, maxBy, subscribe, propertyOf} from '../../utils/functions'
import {LWMColor} from '../../utils/colors'
import {initiateDownloadWithDefaultFilenameSuffix} from '../../xls-download/xls-download'
import {ActionType, AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'
import {ReportCardEntryService} from '../../services/report-card-entry.service'
import {LabworkAtom} from '../../models/labwork.model'
import {MatPaginator} from '@angular/material/paginator'
import {MatSort, MatSortHeader} from '@angular/material/sort'
import {Sort} from '@angular/material/sort'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {ExplicitEvaluationKind} from '../../services/lwm.service'
import {Router} from '@angular/router'
import {MatButton} from '@angular/material/button'
import {MatTooltip} from '@angular/material/tooltip'
import {MatIcon} from '@angular/material/icon'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatChipSet, MatChip} from '@angular/material/chips'

interface Eval {
    firstName: string,
    lastName: string,
    systemId: string,
    studentId: string,
    passed: boolean,
    lastModified: Date,
    evalKind?: ExplicitEvaluationKind
}

interface Summary {
    text: string,
    color: LWMColor
}

@Component({
    selector: 'lwm-evaluation-list',
    templateUrl: './evaluation-list.component.html',
    styleUrls: ['./evaluation-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, MatChipSet, MatChip, MatFormField, MatLabel, MatInput, MatTable, MatSort, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatSortHeader, MatCellDef, MatCell, MatIcon, MatTooltip, MatButton, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, MatPaginator]
})
export class EvaluationListComponent implements OnInit {
    private readonly evalService = inject(ReportCardEvaluationService)
    private readonly reportCardService = inject(ReportCardEntryService)
    private readonly loadingService = inject(LoadingService)
    private readonly router = inject(Router)
    private readonly destroyRef = inject(DestroyRef)

    private static readonly evalLabel = 'Evaluieren'

    private static readonly pssoLabel = 'Prüfungsleistungen (PSSO) herunterladen'

    private static readonly detailReportCardsLabel = 'Detailierte Praktikumsleistungen herunterladen'

    readonly labwork = input.required<LabworkAtom>()
    readonly hasPermission = input.required<boolean>()

    readonly matSort = viewChild.required(MatSort)
    readonly paginator = viewChild.required(MatPaginator)

    readonly columns: TableHeaderColumn[]
    readonly displayedColumns: string[]
    readonly dataSource = new MatTableDataSource<Eval>()
    readonly pageSizeOptions: number[]
    readonly tableContent: (model: Readonly<Eval>, attr: string) => string
    readonly sort: Sort = {active: 'lastModified', direction: 'desc'}

    readonly summary = signal<Summary[]>([])

    constructor() {
        this.columns = [
            {title: 'GMID', attr: 'systemId'},
            {title: 'Nachname', attr: 'lastName'},
            {title: 'Vorname', attr: 'firstName'},
            {title: 'Bestanden', attr: 'passed'},
            {title: 'Datum', attr: 'lastModified'}
        ]
        this.displayedColumns = this.columns.map(_ => _.attr)
        this.tableContent = (e, attr) => {
            switch (attr) {
                case 'passed':
                    return e.passed ? 'Ja' : 'Nein'
                case 'lastModified':
                    return format(e.lastModified, 'dd.MM.yyyy - HH:mm')
                default:
                    return propertyOf(e, attr)
            }
        }
        this.pageSizeOptions = [25, 50, 100]
    }

    ngOnInit(): void {
        this.setupDataSource()

        this.updateUI(this.toEval(this.evalService.getAll(this.courseId(), this.labworkId())))

        if (this.hasPermission()) {
            this.displayedColumns.push('action')
        }
    }

    private updateUI = (evals: Observable<Eval[]>) => {
        subscribe(
            evals.pipe(takeUntilDestroyed(this.destroyRef)),
            xs => {
                this.dataSource.data = xs
                this.sortDataSource()
            }
        )
    }

    private setupDataSource = () => {
        this.dataSource.sortingDataAccessor = (data, property) => {
            switch (property) {
                case 'date':
                    return new Date(data.lastModified)
                default:
                    return propertyOf(data, property)
            }
        }
        this.dataSource.paginator = this.paginator()
        this.dataSource.sort = this.matSort()
        this.dataSource.filterPredicate = (e, filter) =>
            e.systemId.toLowerCase().includes(filter) ||
            e.firstName.toLowerCase().includes(filter) ||
            e.lastName.toLowerCase().includes(filter) ||
            (e.passed ? 'Ja' : 'Nein').toLowerCase().includes(filter) ||
            format(e.lastModified, 'dd.MM.yyyy - HH:mm').includes(filter)


        this.sortDataSource()
    }

    private sortDataSource = () => {
        const matSort = this.matSort()
        matSort.active = this.sort.active
        matSort.direction = this.sort.direction
        matSort.sortChange.emit(this.sort)
    }

    private labworkId = () =>
        this.labwork().id

    private courseId = () =>
        this.labwork().course.id

    applyFilter = (filterValue: string) =>
        this.dataSource.filter = filterValue.trim().toLowerCase() // TODO override this.dataSource.filterPredicate if needed

    actions = (): ActionType[] =>
        this.hasPermission() ?
            [
                {type: 'evaluate', label: EvaluationListComponent.evalLabel},
                {type: 'download', label: EvaluationListComponent.pssoLabel},
                {type: 'download', label: EvaluationListComponent.detailReportCardsLabel},
            ] :
            []

    onAction = (action: ActionType) => {
        switch (action.type) {
            case 'evaluate':
                this.evaluate()
                break
            case 'download':
                switch (action.label) {
                    case EvaluationListComponent.pssoLabel:
                        this.downloadGraduates()
                        break
                    case EvaluationListComponent.detailReportCardsLabel:
                        this.downloadReportCardStats()
                        break
                    default:
                        break
                }
                break
            default:
                break
        }
    }

    onDelete = (e: Readonly<Eval>) => {
    }

    onEdit = (e: Readonly<Eval>) => {
    }

    onSelect = (e: Readonly<Eval>) =>
        this.router.navigate(['students', e.studentId])

    private downloadGraduates = () => {
        subscribe(this.evalService.download(this.courseId(), this.labworkId()).pipe(takeUntilDestroyed(this.destroyRef)), blob => {
            initiateDownloadWithDefaultFilenameSuffix('Absolventen', this.labwork(), blob)
        })
    }

    private downloadReportCardStats = () => {
        subscribe(this.reportCardService.download(this.courseId(), this.labworkId()).pipe(takeUntilDestroyed(this.destroyRef)), blob => {
            initiateDownloadWithDefaultFilenameSuffix('Notenhefte', this.labwork(), blob)
        })
    }

    private evaluate = () =>
        this.updateUI(withSpinning<Eval[]>(this.loadingService)(this.toEval(this.evalService.create(this.courseId(), this.labworkId()))))

    private toEval = (evals$: Observable<ReportCardEvaluationAtom[]>): Observable<Eval[]> => {
        const updateStats = (evals: Eval[]) => {
            if (isEmpty(evals)) {
                return
            }

            const formatPercent = (n: number) => (n * 100).toFixed(2)

            const attendees = evals.length
            const passed = count(evals, _ => _.passed)
            const failed = attendees - passed
            const passedPercent = passed / attendees
            const failedPercent = 1.0 - passedPercent

            this.summary.set([
                {color: 'primary', text: `Teilnehmer ${attendees}`},
                {color: 'primary', text: `Bestanden ${passed} (${formatPercent(passedPercent)} %)`},
                {color: 'primary', text: `Durchgefallen ${failed} (${formatPercent(failedPercent)} %)`},
            ])
        }

        const go = (evals: Readonly<ReportCardEvaluationAtom[]>): Eval[] => mapMap(
            groupBy([...evals], _ => _.student.id),
            (_, xs) => {
                const first = xs[0]
                const passed = xs.reduce((acc, x) => acc && x.bool, true)
                // tslint:disable-next-line:no-non-null-assertion
                const latest = maxBy(xs, (lhs, rhs) => lhs.lastModified.getTime() > rhs.lastModified.getTime())!!.lastModified

                return {
                    firstName: first.student.firstname,
                    lastName: first.student.lastname,
                    systemId: first.student.systemId,
                    studentId: first.student.id,
                    passed: passed,
                    lastModified: latest,
                    evalKind: explicitEvaluationKind(xs)
                }
            })

        return evals$.pipe(map(go), tap(updateStats))
    }

    isEvaluatedExplicitly = (e: Eval) =>
        e.evalKind !== undefined

    isFastForwarded = (e: Eval) =>
        e.evalKind === 'fastForward'
}
