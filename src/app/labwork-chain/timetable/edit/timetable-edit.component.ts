import {afterRenderEffect, Component, computed, effect, inject, input, output, signal, viewChild} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {MatDialog} from '@angular/material/dialog'
import {TimetableService} from '../../../services/timetable.service'
import {EMPTY, Observable} from 'rxjs'
import {TimetableAtom} from '../../../models/timetable'
import {TimetableEntryComponent} from '../entry/timetable-entry.component'
import {AuthorityService} from '../../../services/authority.service'
import {map} from 'rxjs/operators'
import {RoomService} from '../../../services/room.service'
import {
    calculateWorkload,
    isValidTimetableEntry,
    makeCalendarEvents,
    slotTimes,
    updateTimetable$,
    updateTimetableEntry$
} from '../timetable-view-model'
import {User} from '../../../models/user.model'
import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {openDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {LWMDateAdapter} from '../../../utils/lwmdate-adapter'
import {FormControl, Validators, ReactiveFormsModule} from '@angular/forms'
import {colors} from '../../../utils/colors'
import {CalendarOptions, DateSelectArg, EventClickArg, EventDropArg} from '@fullcalendar/core'
import interactionPlugin, {EventResizeDoneArg} from '@fullcalendar/interaction'
import timeGridPlugin from '@fullcalendar/timegrid'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {MatButtonToggle, MatButtonToggleGroup} from '@angular/material/button-toggle'
import {injectPhone} from '../../../utils/breakpoints'
import {MatDatepickerInput, MatDatepickerToggle, MatDatepicker} from '@angular/material/datepicker'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatSuffix} from '@angular/material/form-field'
import {AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'

// Stable references, otherwise FullCalendar resets the options.
const staticCalendarOptions: CalendarOptions = {
    plugins: [timeGridPlugin, interactionPlugin],
    initialView: 'timeGridWeek',
    locale: 'de',
    weekends: false,
    allDaySlot: false,
    slotDuration: '00:15:00',
    slotLabelInterval: {hours: 1},
    slotEventOverlap: false,
    slotMinTime: '08:00:00',
    slotMaxTime: '22:00:00',
    headerToolbar: false,
    selectAllow: ({start, end}) => isValidTimetableEntry(start, end),
    selectMirror: true,
    selectMinDistance: 10,
    longPressDelay: 400,
    eventColor: colors.primary,
    unselectAuto: false
}

const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr']

/** 1 (Monday) to 5 (Friday) */
type Weekday = number

@Component({
    selector: 'lwm-timetable-edit',
    templateUrl: './timetable-edit.component.html',
    styleUrls: ['./timetable-edit.component.scss'],
    providers: LWMDateAdapter.defaultProviders(),
    imports: [
        AbstractHeaderComponent,
        ReactiveFormsModule,
        MatFormField,
        MatLabel,
        MatInput,
        MatDatepickerInput,
        MatDatepickerToggle,
        MatSuffix,
        MatDatepicker,
        FullCalendarModule,
        MatButtonToggleGroup,
        MatButtonToggle
    ]
})
export class TimetableEditComponent {
    private readonly dialog = inject(MatDialog)
    private readonly timetableService = inject(TimetableService)
    private readonly authorityService = inject(AuthorityService)
    private readonly roomService = inject(RoomService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly canEdit = input.required<boolean>()

    readonly timetableChange = output<() => Observable<TimetableAtom>>()

    readonly headerTitle = computed(
        () => `${this.canEdit() ? 'Rahmenplanbearbeitung' : 'Rahmenplan'} für ${this.labwork().label}`
    )
    readonly startDate = new FormControl<Date | null>(null, Validators.required)

    readonly workloads = computed(() =>
        calculateWorkload(this.timetable().entries).sort((lhs, rhs) => lhs.workload - rhs.workload)
    )

    // Five columns are too narrow on phones to read and edit the entries, so they show a single day.
    // The week remains available to move an entry to another day.
    protected readonly weekdays = weekdays
    protected readonly phone = injectPhone()
    protected readonly shown = signal<Weekday | 'week'>(Math.min(Math.max(new Date().getDay(), 1), 5))
    private readonly calendar = viewChild.required(FullCalendarComponent)

    readonly calendarOptions = computed<CalendarOptions>(() => ({
        ...staticCalendarOptions,
        dayHeaderFormat: {weekday: this.phone() ? 'short' : 'long'},
        selectable: this.canEdit(),
        editable: this.canEdit(),
        select: this.onSelect,
        // Its presence makes the entries focusable.
        eventClick: this.canEdit() ? this.onEntryClick : undefined,
        eventDrop: this.onMove,
        eventResize: this.onMove,
        events: makeCalendarEvents(this.timetable())
    }))

    constructor() {
        afterRenderEffect(() => {
            const shown = this.phone() ? this.shown() : 'week'
            const calendar = this.calendar().getApi()
            if (shown === 'week') {
                calendar.changeView('timeGridWeek')
            } else {
                // The entries lie in the current week.
                const date = new Date()
                date.setDate(date.getDate() + shown - date.getDay())
                calendar.changeView('timeGridDay', date)
            }
        })
        // Editing pauses while a new entry is created. Afterwards its placeholder would cover the entry.
        afterRenderEffect(() => {
            if (this.canEdit()) this.calendar().getApi().unselect()
        })
        effect(() => {
            this.startDate.reset({value: this.timetable().start, disabled: !this.canEdit()}, {emitEvent: false})
        })
    }

    private onSelect = ({start, end}: DateSelectArg) => this.onDateSelection(start, end)

    private onEntryClick = ({event}: EventClickArg) => this.onEventClick(Number(event.id))

    private onMove = (arg: EventDropArg | EventResizeDoneArg) => {
        const {id, start, end} = arg.event
        // Alt-drag requests a copy, which the timetable does not support.
        const copy = 'delta' in arg && arg.jsEvent.altKey
        if (copy || !start || !end || !isValidTimetableEntry(start, end)) {
            arg.revert()
            return
        }
        this.onTimeChange(Number(id), start, end)
    }

    onStartDateChange(start: Date) {
        this.timetableChange.emit(() => updateTimetable$(this.timetableService, this.timetable(), {start}))
    }

    onDateSelection(start: Date, end: Date) {
        this.timetableChange.emit(() => {
            const timetable = this.timetable()
            const dialog = this.timetableEntryDialog(DialogMode.create, [])
            return openDialog(dialog, result => {
                if (result.kind !== 'update') return EMPTY
                const entry = {...slotTimes(start, end), room: result.room, supervisor: result.supervisors}
                return updateTimetable$(this.timetableService, timetable, {entries: [...timetable.entries, entry]})
            })
        })
    }

    onEventClick(index: number) {
        this.timetableChange.emit(() => {
            const timetable = this.timetable()
            const {supervisor, room} = timetable.entries[index]
            const dialog = this.timetableEntryDialog(DialogMode.edit, supervisor, room)
            return openDialog(dialog, result => {
                switch (result.kind) {
                    case 'delete':
                        return updateTimetable$(this.timetableService, timetable, {
                            entries: timetable.entries.filter((_, i) => i !== index)
                        })
                    case 'update':
                        return updateTimetableEntry$(this.timetableService, timetable, index, {
                            room: result.room,
                            supervisor: result.supervisors
                        })
                }
            })
        })
    }

    onTimeChange(index: number, start: Date, end: Date) {
        this.timetableChange.emit(() =>
            updateTimetableEntry$(this.timetableService, this.timetable(), index, slotTimes(start, end))
        )
    }

    private timetableEntryDialog = (mode: DialogMode, supervisors: User[], room?: {id: string}) => {
        return TimetableEntryComponent.instance(
            this.dialog,
            mode,
            this.roomService.getAll(),
            supervisors,
            this.authorityService
                .getAuthoritiesForCourse(this.labwork().course.id)
                .pipe(map(xs => xs.map(x => x.user))),
            room
        )
    }
}
