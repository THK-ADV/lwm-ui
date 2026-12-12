import {Component, DestroyRef, inject, input, output} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../../../models/labwork.model'
import {AssignmentEntry} from '../../../models/assignment-plan.model'
import {map, Observable, switchMap} from 'rxjs'
import {MatDialog} from '@angular/material/dialog'
import {AssignmentEntriesService} from '../../../services/assignment-entries.service'
import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {assignmentEntryFormPayload, assignmentEntryProtocol} from './assignment-entry-view-model'
import {openDialog, openDialogFromPayload} from '../../../shared-dialogs/dialog-open-combinator'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {DecisionDialogComponent} from '../../../shared-dialogs/decision-dialog/decision-dialog.component'
import {AssignmentEntryTakeoverDialogComponent} from '../takeover-dialog/assignment-entry-takeover-dialog.component'
import {AbstractAssignmentPlanViewComponent} from '../../abstract-assignment-plan-view/abstract-assignment-plan-view.component'

@Component({
    selector: 'lwm-assignment-plan-edit',
    templateUrl: './assignment-plan-edit.component.html',
    styleUrls: ['./assignment-plan-edit.component.scss'],
    imports: [AbstractAssignmentPlanViewComponent]
})
export class AssignmentPlanEditComponent {
    private readonly service = inject(AssignmentEntriesService)
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly assignmentEntries = input.required<Readonly<AssignmentEntry[]>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly assignmentEntriesUpdate = output<Readonly<AssignmentEntry[]>>()

    onCreate() {
        if (this.assignmentEntries().length) return this.addEntry()

        const dialog = DecisionDialogComponent.instance(
            this.dialog, 'Einträge selbst hinzufügen', 'Aufgabenplan eines Praktikums kopieren'
        )
        dialog.afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(decision => {
            if (decision?.kind === 'first') this.addEntry()
            if (decision?.kind === 'second') this.copyEntries()
        })
    }

    private addEntry() {
        const {id, course} = this.labwork()
        const payload = assignmentEntryFormPayload(DialogMode.create, assignmentEntryProtocol(id), this.assignmentEntries().length)
        this.applyChanges(openDialogFromPayload(this.dialog, payload, entry => this.service.create(course.id, entry)).pipe(
            map(created => [...this.assignmentEntries(), created])
        ))
    }

    private copyEntries() {
        const labwork = this.labwork()
        const dialog = AssignmentEntryTakeoverDialogComponent.instance(this.dialog, labwork)
        this.applyChanges(openDialog(dialog, source => this.service.takeover(labwork.course.id, source, labwork.id)))
    }

    onEdit(entry: AssignmentEntry) {
        const {course} = this.labwork()
        const payload = assignmentEntryFormPayload(DialogMode.edit, entry, entry.index)
        this.applyChanges(openDialogFromPayload(this.dialog, payload, body => this.service.update(course.id, entry.id, body)).pipe(
            map(updated => this.assignmentEntries().map(e => e.id === updated.id ? updated : e))
        ))
    }

    onDelete(entry: AssignmentEntry) {
        const {id, course} = this.labwork()
        const dialog = DeleteDialogComponent.instance(this.dialog, {label: `Termin ${entry.index + 1}. ${entry.label}`, id: entry.id})
        this.applyChanges(openDialog(dialog, entryId => this.service.delete(course.id, entryId)).pipe(
            switchMap(() => this.service.getAll(course.id, id))
        ))
    }

    private applyChanges(changes: Observable<AssignmentEntry[]>) {
        changes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(entries => this.assignmentEntriesUpdate.emit(entries))
    }
}
