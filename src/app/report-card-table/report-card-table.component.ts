import {Component, DestroyRef, computed, inject, input, linkedSignal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MatDialog} from '@angular/material/dialog'
import {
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
import {AuthorityAtom} from '../models/authority.model'
import {hasCourseRole, isAdmin} from '../utils/role-checker'
import {UserRole} from '../models/role.model'
import {RescheduleComponent} from '../reschedule/reschedule.component'
import {ReportCardTableModel, ReportCardTableEntry, byModificationDate} from './report-card-table-utils'
import {AlertService} from '../services/alert.service'
import {AnnotationComponent} from '../annotation/annotation.component'
import {ReportCardEntryRowRescheduleComponent} from './report-card-entry-row-reschedule/report-card-entry-row-reschedule.component'
import {MatBadge} from '@angular/material/badge'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatIconButton} from '@angular/material/button'
import {EntryTypeBonusFieldComponent} from './entry-type-bonus-field/entry-type-bonus-field.component'
import {TernaryEntryTypeToggleComponent} from './ternary-entry-type-toggle/ternary-entry-type-toggle.component'

@Component({
    selector: 'lwm-report-card-table',
    templateUrl: './report-card-table.component.html',
    styleUrls: ['./report-card-table.component.scss'],
    imports: [
        MatTable,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatCellDef,
        MatCell,
        TernaryEntryTypeToggleComponent,
        EntryTypeBonusFieldComponent,
        ReportCardEntryRowRescheduleComponent,
        MatIconButton,
        MatTooltip,
        MatIcon,
        MatBadge,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow
    ]
})
export class ReportCardTableComponent {
    private readonly dialog = inject(MatDialog)
    private readonly alertService = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    // Permissions
    readonly auths = input.required<Readonly<AuthorityAtom[]>>()
    readonly courseId = input<string>()
    readonly studentId = input<string>()
    readonly canReschedule = computed(() => {
        const course = this.courseId()
        return (
            !!course &&
            (isAdmin(this.auths()) ||
                hasCourseRole(this.auths(), course, UserRole.courseEmployee, UserRole.courseManager))
        )
    })

    readonly canAnnotate = computed(() => {
        const course = this.courseId()
        return !!course && (this.canReschedule() || hasCourseRole(this.auths(), course, UserRole.courseAssistant))
    })
    readonly canApprove = computed(
        () => !!this.studentId() && this.canAnnotate() && this.studentId() !== this.auths()[0]?.user.id
    )

    // Content
    readonly tableModel = input.required<ReportCardTableModel>()
    readonly rows = linkedSignal(() => this.tableModel().rows)
    readonly displayedColumns = computed(() => {
        const c = this.tableModel().columns.map(_ => _.attr)

        if (this.canReschedule() || this.canAnnotate()) {
            c.push('action')
        }

        return c
    })

    // reschedule dialog

    openRescheduleDialog(row: ReportCardTableEntry) {
        if (!('student' in row.entry)) return
        const dialog = RescheduleComponent.instance(this.dialog, row.entry)
        dialog
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(reschedule => {
                if (!reschedule) return
                const updated = {...row, reschedules: [...row.reschedules, reschedule].sort(byModificationDate)}
                this.rows.update(rows => rows.map(item => (item === row ? updated : item)))
                this.alertService.reportSuccess(`Termin „${row.entry.label}“ verschoben.`)
            })
    }

    openAnnotationDialog(row: ReportCardTableEntry) {
        if (!('student' in row.entry)) return
        const dialog = AnnotationComponent.instance(this.dialog, row.entry, this.auths()[0].user)
        dialog
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(change => {
                if (!change) return
                this.rows.update(rows =>
                    rows.map(item => (item === row ? {...row, annotationCount: row.annotationCount + change} : item))
                )
            })
    }
}
