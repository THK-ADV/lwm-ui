import {Component, DestroyRef, computed, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {TimetableAtom} from '../../../models/timetable'
import {ScheduleEntryEvent, ScheduleEntryProps} from '../view/schedule-view-model'
import {LabworkScheduleEntry, SchedulePlan, ScheduleEntryService} from '../../../services/schedule-entry.service'
import {LWMActionType} from '../../../table-action-button/lwm-actions'
import {ConfirmDialogComponent} from '../../../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {MatDialog} from '@angular/material/dialog'
import {openConfirmationDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {makeScheduleEntryEvents, previewEntries} from './schedule-preview-view-model'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {LoadingService} from '../../../services/loading.service'
import {ActionType, AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'
import {AbstractScheduleViewComponent} from '../../abstract-schedule-view/abstract-schedule-view.component'

@Component({
    selector: 'lwm-schedule-preview',
    templateUrl: './schedule-preview.component.html',
    styleUrls: ['./schedule-preview.component.scss'],
    imports: [AbstractHeaderComponent, AbstractScheduleViewComponent]
})
export class SchedulePreviewComponent {
    private readonly dialog = inject(MatDialog)
    private readonly service = inject(ScheduleEntryService)
    private readonly loadingService = inject(LoadingService)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly plan = input.required<Readonly<SchedulePlan>>()

    readonly createScheduleEmitter = output<LabworkScheduleEntry[]>()
    readonly deleteSchedulePreviewEmitter = output<void>()

    readonly dates = computed<ScheduleEntryEvent<ScheduleEntryProps>[]>(() =>
        makeScheduleEntryEvents(previewEntries(this.plan()))
    )
    readonly headerTitle = computed(() => `Staffelplan-Vorschau für ${this.labwork().label}`)

    canDeleteAndCommit = (): ActionType[] => (this.hasPermission() ? [{type: 'delete'}, {type: 'upload'}] : [])

    performAction = (action: LWMActionType) => {
        switch (action) {
            case 'delete':
                this.delete()
                break
            case 'upload':
                this.commit()
                break
            default:
                break
        }
    }

    private delete = () => {
        const dialogRef = DeleteDialogComponent.instance(this.dialog, {
            id: this.labwork().id,
            label: 'Staffelplan-Vorschau inkl. Gruppen'
        })

        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(id => {
                if (id !== undefined) this.deleteSchedulePreviewEmitter.emit()
            })
    }

    private commit = () => {
        if (!this.plan().entries.length) return

        const dialogRef = ConfirmDialogComponent.instance(this.dialog, {
            title: 'Staffelplan erstellen',
            body: {kind: 'text', value: 'Möchten Sie den Staffelplan erstellen?'}
        })

        openConfirmationDialog(dialogRef, () =>
            this.service.create(this.labwork().course.id, this.plan()).pipe(this.loadingService.withSpinning())
        )
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(entries => this.createScheduleEmitter.emit(entries))
    }
}
