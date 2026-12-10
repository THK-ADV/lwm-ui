import {Component, OnDestroy, OnInit, computed, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {TimetableAtom} from '../../../models/timetable'
import {ScheduleEntryEvent, ScheduleEntryProps} from '../view/schedule-view-model'
import {ScheduleEntryGen, ScheduleEntryService} from '../../../services/schedule-entry.service'
import {LWMActionType} from '../../../table-action-button/lwm-actions'
import {ConfirmDialogComponent} from '../../../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {MatDialog} from '@angular/material/dialog'
import {subscribeConfirmationDialog, subscribeDeleteDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {of, Subscription} from 'rxjs'
import {createSchedule, makeScheduleEntryEvents} from './schedule-preview-view-model'
import {ScheduleEntryAtom} from '../../../models/schedule-entry.model'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {voidF} from '../../../utils/functions'
import {LoadingService, withSpinning} from '../../../services/loading.service'
import {ActionType, AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'
import {AbstractScheduleViewComponent} from '../../abstract-schedule-view/abstract-schedule-view.component'

@Component({
    selector: 'lwm-schedule-preview',
    templateUrl: './schedule-preview.component.html',
    styleUrls: ['./schedule-preview.component.scss'],
    imports: [AbstractHeaderComponent, AbstractScheduleViewComponent]
})
export class SchedulePreviewComponent implements OnInit, OnDestroy {
    private readonly dialog = inject(MatDialog)
    private readonly service = inject(ScheduleEntryService)
    private readonly loadingService = inject(LoadingService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly entries = input.required<Readonly<ScheduleEntryGen[]>>()

    readonly createScheduleEmitter = output<ScheduleEntryAtom[]>()
    readonly deleteSchedulePreviewEmitter = output<void>()

    readonly dates = computed<ScheduleEntryEvent<ScheduleEntryProps>[]>(() =>
        makeScheduleEntryEvents(this.entries())
    )
    headerTitle: string
    private subs: Subscription[]

    constructor() {
        this.subs = []
    }

    ngOnInit() {
        console.log('schedule preview component loaded')

        this.headerTitle = `Staffelplan-Vorschau für ${this.labwork().label}`
    }

    ngOnDestroy() {
        this.subs.forEach(s => s.unsubscribe())
    }

    canDeleteAndCommit = (): ActionType[] =>
        this.hasPermission() ? [{type: 'delete', label: undefined}, {type: 'upload', label: undefined}] : []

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
        const dialogRef = DeleteDialogComponent.instance(
            this.dialog,
            {
                id: this.labwork().id,
                label: 'Staffelplan-Vorschau inkl. Gruppen'
            }
        )

        const s = subscribeDeleteDialog(
            dialogRef,
            of,
            () => this.deleteSchedulePreviewEmitter.emit(),
            console.log
        )

        this.subs.push(s)
    }

    private commit = () => {
        const dialogRef = ConfirmDialogComponent.instance(
            this.dialog,
            {title: 'Staffelplan erstellen', body: {kind: 'text', value: 'Möchten Sie den Staffelplan erstellen?'}},
        )

        const spinning = withSpinning<ScheduleEntryAtom[]>(this.loadingService)

        const s = subscribeConfirmationDialog(
            dialogRef,
            () => spinning(createSchedule(this.labwork().course.id, this.labwork().id, this.entries(), this.service)),
            xs => this.createScheduleEmitter.emit(xs),
            voidF
        )

        this.subs.push(s)
    }
}
