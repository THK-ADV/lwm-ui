import {AfterViewInit, Component, OnDestroy, inject, input, linkedSignal, viewChild, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {MatDialog} from '@angular/material/dialog'
import {TimetableService} from '../../../services/timetable.service'
import {subscribe} from '../../../utils/functions'
import {EMPTY, Observable, Subscription} from 'rxjs'
import {TimetableAtom} from '../../../models/timetable'
import {TimetableEntryComponent, TimetableEntryDialogResult} from '../entry/timetable-entry.component'
import {AuthorityService} from '../../../services/authority.service'
import {filter, map, switchMap} from 'rxjs/operators'
import {RoomService} from '../../../services/room.service'
import {
    CalendarEvent,
    createTimetableEntry$,
    removeTimetableEntry$,
    updateStartDate,
    updateSupervisorAndRoom,
    updateTime,
    updateTimetable$,
    updateTimetableEntry$
} from '../timetable-view-model'
import {User} from '../../../models/user.model'
import {Room} from '../../../models/room.model'
import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {isDate} from '../../../utils/type.check.utils'
import {openDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {AbstractTimetableViewComponent} from '../../abstract-timetable-view/abstract-timetable-view.component'

@Component({
    selector: 'lwm-timetable-edit',
    templateUrl: './timetable-edit.component.html',
    styleUrls: ['./timetable-edit.component.scss'],
    imports: [AbstractTimetableViewComponent]
})
export class TimetableEditComponent implements AfterViewInit, OnDestroy {
    private readonly dialog = inject(MatDialog)
    private readonly timetableService = inject(TimetableService)
    private readonly authorityService = inject(AuthorityService)
    private readonly roomService = inject(RoomService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    // the timetable including the updates made in this view
    protected readonly currentTimetable = linkedSignal(() => this.timetable())

    readonly timetableUpdate = output<TimetableAtom>()

    readonly timetableComponent = viewChild.required(AbstractTimetableViewComponent)

    private subs: Subscription[]

    constructor() {
        this.subs = []
    }

    ngAfterViewInit() {
        this.observeStartDateChanges()
    }

    ngOnDestroy() {
        this.subs.forEach(s => s.unsubscribe())
    }

    private observeStartDateChanges = () => {
        this.updateCalendar$(this.timetableComponent().startDateControl().valueChanges.pipe(
            filter(isDate),
            switchMap(d => updateTimetable$(this.timetableService, this.currentTimetable(), updateStartDate(d)))
        ))
    }

    private updateCalendar = (t: TimetableAtom) => {
        console.log('updating cal')

        this.currentTimetable.set(t)
        this.timetableUpdate.emit(t)
    }

    private updateCalendar$ = (o: Observable<TimetableAtom>) => {
        this.subs.push(subscribe(o, this.updateCalendar))
    }

    onDateSelection = (event: CalendarEvent) => {
        const dialogRef = this.timetableEntryDialog(DialogMode.create, [])

        this.updateCalendar$(openDialog(
            dialogRef,
            this.createIfNeeded(parseInt(event.id), event.start, event.end)
        ))
    }

    onEventClick = (event: CalendarEvent) => {
        const dialogRef = this.timetableEntryDialog(
            DialogMode.edit,
            this.currentTimetable().entries[parseInt(event.id)].supervisor,
            event.extendedProps.room
        )

        this.updateCalendar$(openDialog(
            dialogRef,
            this.updateIfNeeded(parseInt(event.id))
        ))
    }

    onEventDrop = (event: CalendarEvent) => {
        this.updateCalendar$(updateTimetableEntry$(
            this.timetableService,
            this.currentTimetable(),
            parseInt(event.id),
            updateTime(event.start, event.end)
        ))
    }

    onEventResize = (event: CalendarEvent) => {
        this.updateCalendar$(updateTimetableEntry$(
            this.timetableService,
            this.currentTimetable(),
            parseInt(event.id),
            updateTime(event.start, event.end)
        ))
    }

    private timetableEntryDialog = (mode: DialogMode, supervisors: User[], room?: Room) => {
        return TimetableEntryComponent.instance(
            this.dialog,
            mode,
            this.roomService.getAll(),
            supervisors,
            this.authorityService.getAuthoritiesForCourse(this.labwork().course.id).pipe(
                map(xs => xs.map(x => x.user))
            ),
            room
        )
    }

    private updateIfNeeded = (id: number): (reason: TimetableEntryDialogResult) => Observable<TimetableAtom> => {
        return reason => {
            switch (reason.kind) {
                case 'update':
                    return updateTimetableEntry$(
                        this.timetableService,
                        this.currentTimetable(),
                        id,
                        updateSupervisorAndRoom(reason.room, reason.supervisors)
                    )
                case 'delete':
                    return removeTimetableEntry$(
                        this.timetableService,
                        this.currentTimetable(),
                        id
                    )
                case 'cancel':
                    return EMPTY
            }
        }
    }

    private createIfNeeded = (id: number, start: Date, end: Date): (reason: TimetableEntryDialogResult) => Observable<TimetableAtom> => {
        return reason => {
            switch (reason.kind) {
                case 'update':
                    return createTimetableEntry$(
                        this.timetableService,
                        this.currentTimetable(),
                        reason.supervisors,
                        reason.room,
                        start,
                        end,
                    )
                case 'delete':
                case 'cancel':
                    return EMPTY
            }
        }
    }
}
