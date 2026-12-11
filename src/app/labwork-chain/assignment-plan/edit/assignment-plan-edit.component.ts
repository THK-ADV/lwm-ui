import {Component, DestroyRef, inject, input, output, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../../../models/labwork.model'
import {AssignmentEntry} from '../../../models/assignment-plan.model'
import {of} from 'rxjs'
import {MatDialog} from '@angular/material/dialog'
import {AssignmentEntriesService} from '../../../services/assignment-entries.service'
import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {LWMActionType} from '../../../table-action-button/lwm-actions'
import {
    assignmentEntryFormPayload,
    assignmentEntryProtocol,
    createAssignmentEntry$,
    deleteAndFetchAssignmentEntry$,
    takeoverAssignmentEntries$,
    updateAssignmentEntry$
} from './assignment-entry-view-model'
import {compose, isEmpty, subscribe} from '../../../utils/functions'
import {openDialog, openDialogFromPayload} from '../../../shared-dialogs/dialog-open-combinator'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {Decision, DecisionDialogComponent} from '../../../shared-dialogs/decision-dialog/decision-dialog.component'
import {AssignmentEntryTakeoverDialogComponent} from '../takeover-dialog/assignment-entry-takeover-dialog.component'
import {AbstractAssignmentPlanViewComponent} from '../../abstract-assignment-plan-view/abstract-assignment-plan-view.component'

@Component({
    selector: 'lwm-assignment-plan-edit',
    templateUrl: './assignment-plan-edit.component.html',
    styleUrls: ['./assignment-plan-edit.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractAssignmentPlanViewComponent]
})
export class AssignmentPlanEditComponent {
    private readonly assignmentPlanService = inject(AssignmentEntriesService)
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly assignmentEntries = input.required<Readonly<AssignmentEntry[]>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly assignmentEntriesUpdate = output<Readonly<AssignmentEntry[]>>()

    private emit = (xs: Readonly<AssignmentEntry[]>) =>
        this.assignmentEntriesUpdate.emit(xs)

    onCreate = () => {
        const addEntry = () => {
            const protocol = assignmentEntryProtocol(this.labwork().id)
            const payload = assignmentEntryFormPayload(DialogMode.create, protocol, this.nextAssignmentIndex())
            const create$ = createAssignmentEntry$(this.labwork().course.id, this.assignmentPlanService)
            const mergeEntries = (e: Readonly<AssignmentEntry>) => this.assignmentEntries().concat(e)
            subscribe(openDialogFromPayload(this.dialog, payload, create$).pipe(takeUntilDestroyed(this.destroyRef)), compose(mergeEntries, this.emit))
        }

        const copyExisting = () => {
            const dialog = AssignmentEntryTakeoverDialogComponent.instance(
                this.dialog,
                this.labwork()
            )

            const takeover = takeoverAssignmentEntries$(this.labwork().course.id, this.assignmentPlanService, this.labwork().id)
            subscribe(openDialog(dialog, takeover).pipe(takeUntilDestroyed(this.destroyRef)), this.emit)
        }

        const applyCreationStrategy = (d: Decision) => {
            switch (d.kind) {
                case 'first':
                    addEntry()
                    break
                case 'second':
                    copyExisting()
                    break
            }
        }

        const choseCreationStrategy = () => {
            const dialog = DecisionDialogComponent.instance(
                this.dialog, 'Einträge selbst hinzufügen', 'Aufgabenplan eines Praktikums kopieren'
            )
            subscribe(openDialog(dialog, of).pipe(takeUntilDestroyed(this.destroyRef)), applyCreationStrategy)
        }

        if (isEmpty(this.assignmentEntries())) {
            choseCreationStrategy()
        } else {
            addEntry()
        }
    }

    onEdit = (entry: AssignmentEntry) => {
        const payload = assignmentEntryFormPayload(DialogMode.edit, {...entry}, entry.index)
        const update$ = updateAssignmentEntry$(this.labwork().course.id, this.assignmentPlanService)
        const updateEntries = (e: Readonly<AssignmentEntry>) => this.assignmentEntries().map(x => x.id === e.id ? e : x)
        subscribe(openDialogFromPayload(this.dialog, payload, update$).pipe(takeUntilDestroyed(this.destroyRef)), compose(updateEntries, this.emit))
    }

    onDelete = (entry: AssignmentEntry) => {
        const dialogData = {label: `Termin ${entry.index + 1}. ${entry.label}`, id: entry.id}
        const dialogRef = DeleteDialogComponent.instance(this.dialog, dialogData)
        const delete$ = deleteAndFetchAssignmentEntry$(this.labwork(), this.assignmentPlanService)
        subscribe(openDialog(dialogRef, delete$).pipe(takeUntilDestroyed(this.destroyRef)), this.emit)
    }

    canCreate = (): LWMActionType | undefined => {
        return this.hasPermission() ? 'create' : undefined
    }

    private nextAssignmentIndex = (): number =>
        this.assignmentEntries().length
}
