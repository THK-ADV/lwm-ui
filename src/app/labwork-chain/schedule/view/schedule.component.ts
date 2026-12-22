import {Component, computed, DestroyRef, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {makeScheduleEntryEvents, ScheduleEntryEvent, ScheduleEntryProps} from './schedule-view-model'
import {TimetableAtom} from '../../../models/timetable'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {MatDialog} from '@angular/material/dialog'
import {LabworkScheduleEntry, ScheduleEntryService} from '../../../services/schedule-entry.service'
import {subscribeDeleteDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {LoadingService} from '../../../services/loading.service'
import {ActionType, AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'
import {AbstractScheduleViewComponent} from '../../abstract-schedule-view/abstract-schedule-view.component'

@Component({
    selector: 'lwm-schedule',
    templateUrl: './schedule.component.html',
    styleUrls: ['./schedule.component.scss'],
    imports: [AbstractHeaderComponent, AbstractScheduleViewComponent]
})
export class ScheduleComponent {
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)
    private readonly scheduleService = inject(ScheduleEntryService)
    private readonly loadingService = inject(LoadingService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly scheduleEntries = input.required<Readonly<LabworkScheduleEntry[]>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly hasReportCards = input.required<Readonly<boolean>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly deleted = output<void>()

    readonly dates = computed<ScheduleEntryEvent<ScheduleEntryProps>[]>(() =>
        makeScheduleEntryEvents(this.labwork().label, this.scheduleEntries())
    )
    readonly headerTitle = computed(() => `Staffelplan für ${this.labwork().label}`)

    canDelete = (): ActionType[] => (this.hasPermission() ? [{type: 'delete'}] : [])

    onDelete = () => {
        const includeReportCards = this.hasReportCards()
        const dialogRef = DeleteDialogComponent.instance(this.dialog, {
            id: this.labwork().id,
            label: includeReportCards
                ? 'Staffelplan inkl. Notenhefte, Bewertungen, Kommentare und Verschiebungen'
                : 'Staffelplan'
        })

        const {course, id} = this.labwork()
        subscribeDeleteDialog(
            dialogRef,
            () =>
                this.scheduleService.delete(course.id, id, includeReportCards).pipe(this.loadingService.withSpinning()),
            () => {
                if (!this.destroyRef.destroyed) this.deleted.emit()
            },
            console.error
        )
    }
}
