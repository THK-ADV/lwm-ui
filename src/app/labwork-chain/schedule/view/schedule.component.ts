import {Component, computed, DestroyRef, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {ScheduleEntryAtom} from '../../../models/schedule-entry.model'
import {makeScheduleEntryEvents, ScheduleEntryEvent, ScheduleEntryProps} from './schedule-view-model'
import {TimetableAtom} from '../../../models/timetable'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {MatDialog} from '@angular/material/dialog'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'
import {ScheduleEntryService} from '../../../services/schedule-entry.service'
import {subscribeDeleteDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {switchMap} from 'rxjs/operators'
import {updateLabwork$} from '../../../labworks/labwork-view-model'
import {LabworkService} from '../../../services/labwork.service'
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
    private readonly reportCardService = inject(ReportCardEntryService)
    private readonly labworkService = inject(LabworkService)
    private readonly loadingService = inject(LoadingService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly scheduleEntries = input.required<Readonly<ScheduleEntryAtom[]>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly hasReportCards = input.required<Readonly<boolean>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly deleted = output<void>()

    readonly dates = computed<ScheduleEntryEvent<ScheduleEntryProps>[]>(() =>
        makeScheduleEntryEvents(this.scheduleEntries())
    )
    readonly headerTitle = computed(() => `Staffelplan für ${this.labwork().label}`)

    canDelete = (): ActionType[] => this.hasPermission() ? [{type: 'delete', label: undefined}] : []

    onDelete = () => {
        const dialogRef = DeleteDialogComponent.instance(
            this.dialog,
            {
                id: this.labwork().id,
                label: this.hasReportCards() ?
                    'Staffelplan inkl. Notenhefte' :
                    'Staffelplan'
            }
        )

        const labwork = this.labwork()
        const {course, id} = labwork
        const schedule = this.scheduleService.delete(course.id, id)
        const deletion = this.hasReportCards() ? schedule.pipe(
            switchMap(() => this.reportCardService.delete(course.id, id)),
            switchMap(() => updateLabwork$(this.labworkService, labwork, l => ({...l, published: false})))
        ) : schedule

        subscribeDeleteDialog(
            dialogRef,
            () => deletion.pipe(this.loadingService.withSpinning()),
            () => { if (!this.destroyRef.destroyed) this.deleted.emit() },
            console.error
        )
    }
}
