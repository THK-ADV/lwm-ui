import {Component, DestroyRef, OnInit, inject, input, signal, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {TableHeaderColumn} from '../../abstract-crud/abstract-crud.component'
import {catchError, EMPTY, exhaustMap, merge, Observable, Subject, takeUntil} from 'rxjs'
import {ReportCardEvaluation} from '../../models/report-card-evaluation'
import {ReportCardEvaluationService} from '../../services/report-card-evaluation.service'
import {format} from '../../utils/lwmdate-adapter'
import {map, tap} from 'rxjs/operators'
import {LoadingService} from '../../services/loading.service'
import {count, propertyOf} from '../../utils/functions'
import {TableFilterComponent} from '../../table-filter/table-filter.component'
import {initiateDownloadWithDefaultFilenameSuffix} from '../../xls-download/xls-download'
import {ActionType, AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'
import {ReportCardEntryService} from '../../services/report-card-entry.service'
import {LabworkAtom} from '../../models/labwork.model'
import {MatPaginator} from '@angular/material/paginator'
import {MatSort, MatSortHeader} from '@angular/material/sort'
import {Sort} from '@angular/material/sort'
import {
    MatTableDataSource,
    MatTable,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow
} from '@angular/material/table'
import {ExplicitEvaluationKind} from '../../services/lwm.service'
import {Router, RouterLink} from '@angular/router'
import {MatTooltip} from '@angular/material/tooltip'
import {MatIcon} from '@angular/material/icon'
import {germanPaginator} from '../../utils/german-paginator'

interface Eval {
    firstName: string
    lastName: string
    systemId: string
    studentId: string
    passed: boolean
    lastModified: Date
    evalKind: ExplicitEvaluationKind | null
}

interface Summary {
    total: number
    passed: number
}

@Component({
    selector: 'lwm-evaluation-list',
    templateUrl: './evaluation-list.component.html',
    styleUrls: ['./evaluation-list.component.scss'],
    providers: [germanPaginator],
    imports: [
        AbstractHeaderComponent,
        TableFilterComponent,
        MatTable,
        MatSort,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatSortHeader,
        MatCellDef,
        MatCell,
        MatIcon,
        MatTooltip,
        RouterLink,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow,
        MatPaginator
    ]
})
export class EvaluationListComponent implements OnInit {
    private readonly evalService = inject(ReportCardEvaluationService)
    private readonly reportCardService = inject(ReportCardEntryService)
    private readonly loadingService = inject(LoadingService)
    private readonly router = inject(Router)
    private readonly destroyRef = inject(DestroyRef)

    private readonly evaluate = new Subject<void>()

    private static readonly evalLabel = 'Evaluieren'

    private static readonly pssoLabel = 'Prüfungsleistungen (PSSO) herunterladen'

    private static readonly detailReportCardsLabel = 'Detaillierte Praktikumsleistungen herunterladen'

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

    readonly summary = signal<Summary | undefined>(undefined)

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

        const initial = this.evalService.getAll(this.courseId(), this.labworkId()).pipe(
            takeUntil(this.evaluate),
            catchError(() => EMPTY)
        )
        const evaluations = this.evaluate.pipe(
            exhaustMap(() =>
                this.evalService.create(this.courseId(), this.labworkId()).pipe(
                    this.loadingService.withSpinning(),
                    catchError(() => EMPTY)
                )
            )
        )
        this.toEval(merge(initial, evaluations))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(xs => {
                this.dataSource.data = xs
                this.sortDataSource()
            })
    }

    private setupDataSource = () => {
        this.dataSource.paginator = this.paginator()
        this.dataSource.sort = this.matSort()
        this.dataSource.filterPredicate = (e, filter) =>
            e.systemId.toLowerCase().includes(filter) ||
            e.firstName.toLowerCase().includes(filter) ||
            e.lastName.toLowerCase().includes(filter) ||
            (e.passed ? 'Ja' : 'Nein').toLowerCase().includes(filter) ||
            format(e.lastModified, 'dd.MM.yyyy - HH:mm').includes(filter)
    }

    private sortDataSource = () => {
        const matSort = this.matSort()
        matSort.active = this.sort.active
        matSort.direction = this.sort.direction
        matSort.sortChange.emit(this.sort)
    }

    private labworkId = () => this.labwork().id

    private courseId = () => this.labwork().course.id

    applyFilter = (filterValue: string) => (this.dataSource.filter = filterValue.trim().toLowerCase())

    actions = (): ActionType[] =>
        this.hasPermission()
            ? [
                  {type: 'evaluate', label: EvaluationListComponent.evalLabel},
                  {type: 'download', label: EvaluationListComponent.pssoLabel},
                  {type: 'download', label: EvaluationListComponent.detailReportCardsLabel}
              ]
            : []

    onAction = (action: ActionType) => {
        switch (action.type) {
            case 'evaluate':
                this.evaluate.next()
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

    onSelect = (e: Readonly<Eval>) => this.router.navigate(['students', e.studentId])

    private downloadGraduates = () => {
        this.evalService
            .download(this.courseId(), this.labworkId())
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(blob => {
                initiateDownloadWithDefaultFilenameSuffix('Absolventen', this.labwork(), blob)
            })
    }

    private downloadReportCardStats = () => {
        this.reportCardService
            .download(this.courseId(), this.labworkId())
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(blob => {
                initiateDownloadWithDefaultFilenameSuffix('Notenhefte', this.labwork(), blob)
            })
    }

    private toEval = (evals$: Observable<ReportCardEvaluation[]>): Observable<Eval[]> => {
        const updateStats = (evals: Eval[]) =>
            this.summary.set(
                evals.length ? {total: evals.length, passed: count(evals, ({passed}) => passed)} : undefined
            )

        return evals$.pipe(
            map(evals =>
                evals.map(({student, passed, kind, lastModified}) => ({
                    firstName: student.firstname,
                    lastName: student.lastname,
                    systemId: student.systemId,
                    studentId: student.id,
                    passed,
                    lastModified,
                    evalKind: kind
                }))
            ),
            tap(updateStats)
        )
    }

    protected percent = (part: number, total: number) =>
        new Intl.NumberFormat('de', {style: 'percent', maximumFractionDigits: 1}).format(part / total)

    isEvaluatedExplicitly = (e: Eval) => e.evalKind !== null

    isFastForwarded = (e: Eval) => e.evalKind === 'fastForward'
}
