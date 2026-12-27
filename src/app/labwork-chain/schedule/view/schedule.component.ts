import {Component, computed, DestroyRef, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {makeScheduleEntryEvents, ScheduleEntryEvent} from './schedule-view-model'
import {TimetableAtom} from '../../../models/timetable'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {MatDialog} from '@angular/material/dialog'
import {LabworkScheduleEntry, ScheduleEntryService} from '../../../services/schedule-entry.service'
import {openDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {LoadingService} from '../../../services/loading.service'
import {AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'
import {LWMActionType} from '../../../table-action-button/lwm-actions'
import {AbstractScheduleViewComponent} from '../../abstract-schedule-view/abstract-schedule-view.component'

@Component({
    selector: 'lwm-schedule',
    templateUrl: './schedule.component.html',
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
    readonly hasReportCards = input.required<boolean>()
    readonly hasPermission = input.required<boolean>()

    readonly deleted = output<void>()

    readonly dates = computed<ScheduleEntryEvent[]>(() =>
        makeScheduleEntryEvents(this.labwork().label, this.scheduleEntries())
    )
    readonly headerTitle = computed(() => `Staffelplan für ${this.labwork().label}`)

    readonly actions = computed<LWMActionType[]>(() => (this.hasPermission() ? ['delete'] : []))

    onDelete() {
        const {course, id} = this.labwork()
        const includeReportCards = this.hasReportCards()
        const dialog = DeleteDialogComponent.instance(this.dialog, {
            id,
            label: includeReportCards
                ? 'Staffelplan inkl. Notenhefte, Bewertungen, Kommentare und Verschiebungen'
                : 'Staffelplan'
        })
        openDialog(dialog, () =>
            this.scheduleService.delete(course.id, id, includeReportCards).pipe(this.loadingService.withSpinning())
        ).subscribe(() => {
            if (!this.destroyRef.destroyed) this.deleted.emit()
        })
    }
}
