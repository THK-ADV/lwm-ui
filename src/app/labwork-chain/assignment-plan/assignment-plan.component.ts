import {Component, computed, DestroyRef, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../models/labwork.model'
import {AssignmentEntry, sortedByEntryTypes} from '../../models/assignment-plan.model'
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
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'
import {LWMActionType} from '../../table-action-button/lwm-actions'
import {TableActionButtonComponent} from '../../table-action-button/table-action-button.component'
import {MatChipSet, MatChip} from '@angular/material/chips'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {map, Observable, switchMap} from 'rxjs'
import {MatDialog} from '@angular/material/dialog'
import {AssignmentEntriesService} from '../../services/assignment-entries.service'
import {DialogMode} from '../../shared-dialogs/dialog.mode'
import {assignmentEntryFormPayload, assignmentEntryProtocol} from './assignment-entry-view-model'
import {openDialog, openDialogFromPayload} from '../../shared-dialogs/dialog-open-combinator'
import {DeleteDialogComponent} from '../../shared-dialogs/delete/delete-dialog.component'
import {DecisionDialogComponent} from '../../shared-dialogs/decision-dialog/decision-dialog.component'
import {AssignmentEntryTakeoverDialogComponent} from './takeover-dialog/assignment-entry-takeover-dialog.component'

@Component({
    selector: 'lwm-assignment-plan',
    templateUrl: './assignment-plan.component.html',
    imports: [
        AbstractHeaderComponent,
        MatTable,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatCellDef,
        MatCell,
        MatChipSet,
        MatChip,
        TableActionButtonComponent,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow
    ]
})
export class AssignmentPlanComponent {
    private readonly service = inject(AssignmentEntriesService)
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly assignmentEntries = input.required<Readonly<AssignmentEntry[]>>()
    readonly canEdit = input.required<boolean>()
    readonly assignmentEntriesUpdate = output<Readonly<AssignmentEntry[]>>()

    readonly headerTitle = computed(
        () => `${this.canEdit() ? 'Ablaufplanbearbeitung' : 'Ablaufplan'} für ${this.labwork().label}`
    )
    readonly actions = computed<LWMActionType[]>(() => (this.canEdit() ? ['create'] : []))
    readonly displayedColumns = ['index', 'label', 'entryTypes', 'duration', 'action']
    readonly rows = computed(() =>
        this.assignmentEntries()
            .map(sortedByEntryTypes)
            .sort((a, b) => a.index - b.index)
    )

    onCreate() {
        if (this.assignmentEntries().length) return this.addEntry()

        const dialog = DecisionDialogComponent.instance(
            this.dialog,
            'Einträge selbst hinzufügen',
            'Aufgabenplan eines Praktikums kopieren'
        )
        dialog
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(decision => {
                if (decision === 'first') this.addEntry()
                if (decision === 'second') this.copyEntries()
            })
    }

    private addEntry() {
        const {id, course} = this.labwork()
        const payload = assignmentEntryFormPayload(
            DialogMode.create,
            assignmentEntryProtocol(id),
            this.assignmentEntries().length
        )
        this.applyChanges(
            openDialogFromPayload(this.dialog, payload, entry => this.service.create(course.id, entry)).pipe(
                map(created => [...this.assignmentEntries(), created])
            )
        )
    }

    private copyEntries() {
        const labwork = this.labwork()
        const dialog = AssignmentEntryTakeoverDialogComponent.instance(this.dialog, labwork)
        this.applyChanges(openDialog(dialog, source => this.service.takeover(labwork.course.id, source, labwork.id)))
    }

    onEdit(entry: AssignmentEntry) {
        const {id, course} = this.labwork()
        const payload = assignmentEntryFormPayload(DialogMode.edit, {...entry, labwork: id}, entry.index)
        this.applyChanges(
            openDialogFromPayload(this.dialog, payload, body => this.service.update(course.id, entry.id, body)).pipe(
                map(updated => this.assignmentEntries().map(e => (e.id === updated.id ? updated : e)))
            )
        )
    }

    onDelete(entry: AssignmentEntry) {
        const {id, course} = this.labwork()
        const dialog = DeleteDialogComponent.instance(this.dialog, {
            label: `Termin ${entry.index + 1}. ${entry.label}`,
            id: entry.id
        })
        this.applyChanges(
            openDialog(dialog, entryId => this.service.delete(course.id, entryId)).pipe(
                switchMap(() => this.service.getAll(course.id, id))
            )
        )
    }

    private applyChanges(changes: Observable<AssignmentEntry[]>) {
        // Let writes finish after navigation.
        changes.subscribe(entries => {
            if (!this.destroyRef.destroyed) this.assignmentEntriesUpdate.emit(entries)
        })
    }
}
