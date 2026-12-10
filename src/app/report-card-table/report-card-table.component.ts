import {Component, Input, OnDestroy, OnInit, inject} from '@angular/core'
import {ReportCardEntryAtom} from '../models/report-card-entry.model'
import {MatDialog} from '@angular/material/dialog'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {AuthorityAtom} from '../models/authority.model'
import {hasAnyRole} from '../utils/role-checker'
import {UserRole} from '../models/role.model'
import {openDialog} from '../shared-dialogs/dialog-open-combinator'
import {RescheduleComponent} from '../reschedule/reschedule.component'
import {of, Subscription} from 'rxjs'
import {subscribe} from '../utils/functions'
import {updateDataSource} from '../shared-dialogs/dataSource.update'
import {AlertService} from '../services/alert.service'
import {AnnotationComponent, AnnotationDialogAction} from '../annotation/annotation.component'
import {ReportCardRescheduledAtom} from '../models/report-card-rescheduled.model'
import {ReportCardEntryRowRescheduleModel, ReportCardEntryRowRescheduleComponent} from './report-card-entry-row-reschedule/report-card-entry-row-reschedule.component'
import {MatBadge} from '@angular/material/badge'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'
import {EntryTypeBonusFieldComponent} from './entry-type-bonus-field/entry-type-bonus-field.component'
import {TernaryEntryTypeToggleComponent} from './ternary-entry-type-toggle/ternary-entry-type-toggle.component'

// ReportCard Model

export interface ReportCardTableEntry {
    entry: ReportCardEntryAtom
    reschedules: ReportCardRescheduledAtom[]
    annotationCount: number
}

export interface ReportCardTableModel {
    dataSource: MatTableDataSource<ReportCardTableEntry>,
    columns: TableHeaderColumn[]
}

@Component({
    selector: 'lwm-report-card-table',
    templateUrl: './report-card-table.component.html',
    styleUrls: ['./report-card-table.component.scss'],
    standalone: true,
    imports: [MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, TernaryEntryTypeToggleComponent, EntryTypeBonusFieldComponent, ReportCardEntryRowRescheduleComponent, MatButton, MatTooltip, MatIcon, MatBadge, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow]
})
export class ReportCardTableComponent implements OnInit, OnDestroy {
    private readonly dialog = inject(MatDialog)
    private readonly alertService = inject(AlertService)

    constructor() {
        this.displayedColumns = []
        this.subs = []
        this.tableContentFor = (e, attr) => e[attr]
        this.allowRescheduling = false
        this.allowAnnotations = false
    }

    // Permissions
    @Input() auths: Readonly<AuthorityAtom[]>
    @Input() allowRescheduling: boolean
    @Input() allowAnnotations: boolean
    canReschedule: boolean
    canAnnotate: boolean
    canApprove: boolean

    // Content
    @Input() tableModel: ReportCardTableModel
    @Input() tableContentFor: (e: Readonly<ReportCardEntryAtom>, attr: string) => string
    displayedColumns: string []

    private subs: Subscription[]

    ngOnInit() {
        this.canReschedule = this.allowRescheduling && this.hasReschedulePermission(this.auths)
        this.canAnnotate = this.allowAnnotations && this.hasAnnotationPermission(this.auths)
        this.canApprove = this.hasApprovalPermission(this.auths)

        const c = this.tableModel.columns.map(_ => _.attr)

        if (this.canReschedule || this.canAnnotate) {
            c.push('action')
        }

        this.displayedColumns = c
    }

    ngOnDestroy(): void {
        this.subs.forEach(_ => _.unsubscribe())
    }

    entryFor = ({entry, reschedules}: ReportCardTableEntry): ReportCardEntryRowRescheduleModel =>
        [entry, reschedules]

    // permission checks

    private hasReschedulePermission = (auths: Readonly<AuthorityAtom[]>) =>
        hasAnyRole(auths, UserRole.courseEmployee, UserRole.courseManager, UserRole.admin)

    private hasAnnotationPermission = (auths: Readonly<AuthorityAtom[]>) =>
        hasAnyRole(auths, UserRole.courseAssistant, UserRole.courseEmployee, UserRole.courseManager, UserRole.admin)

    private hasApprovalPermission = (auths: Readonly<AuthorityAtom[]>) =>
        hasAnyRole(auths, UserRole.courseAssistant, UserRole.courseEmployee, UserRole.courseManager, UserRole.admin)

    // reschedule dialog

    openRescheduleDialog = (e: ReportCardTableEntry) => {
        const updateTable = (rs: ReportCardRescheduledAtom) => {
            const update = updateDataSource(this.tableModel.dataSource, this.alertService)
            update(
                {...e, reschedules: [...e.reschedules, rs]},
                (lhs, rhs) => lhs.entry.id === rhs.entry.id
            )
        }

        this.subs.push(subscribe(
            openDialog(RescheduleComponent.instance(this.dialog, e.entry, e.reschedules), _ => of(_)),
            updateTable
        ))
    }

    // annotation dialog

    openAnnotationDialog = (e: ReportCardTableEntry) => {
        const updateAnnotations = (f: (annotations: number) => number) => {
            const update = updateDataSource(this.tableModel.dataSource)
            update(
                {...e, annotationCount: f(e.annotationCount)},
                (a, b) => a.entry.id === b.entry.id
            )
        }

        this.subs.push(
            subscribe(
                openDialog(AnnotationComponent.instance(this.dialog, e.entry, this.auths[0].user), _ => of(_)),
                ([_, action]) => {
                    switch (action) {
                        case AnnotationDialogAction.create:
                            updateAnnotations(a => a + 1)
                            break
                        case AnnotationDialogAction.delete:
                            updateAnnotations(a => a - 1)
                            break
                        case AnnotationDialogAction.update:
                            break

                    }
                }
            )
        )
    }
}
