import {afterRenderEffect, Component, computed, effect, input, output, signal, viewChild} from '@angular/core'
import {LWMDateAdapter} from '../../utils/lwmdate-adapter'
import {germanDatepicker} from '../../utils/german-datepicker'
import {LabworkAtom} from '../../models/labwork.model'
import {TimetableAtom} from '../../models/timetable'

import {isValidTimetableEntry, makeCalendarEvents} from '../timetable/timetable-view-model'
import {FormControl, Validators, ReactiveFormsModule} from '@angular/forms'
import {defaultColor, eventColors} from '../../utils/colors'
import {calculateWorkload} from './abstract-timetable-view-model'
import {AllowFunc, CalendarOptions, DateSelectArg, EventClickArg, EventDropArg} from '@fullcalendar/core'
import {EventResizeDoneArg} from '@fullcalendar/interaction'
import {calendarPlugins, fitCalendar} from '../../utils/calendar-plugins'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {MatButtonToggle, MatButtonToggleGroup} from '@angular/material/button-toggle'
import {injectPhone} from '../../utils/breakpoints'
import {MatDatepickerInput, MatDatepickerToggle, MatDatepicker} from '@angular/material/datepicker'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatSuffix} from '@angular/material/form-field'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

const colors = eventColors(defaultColor)

// options which never change. their references stay the same, so FullCalendar won't reset them
const staticCalendarOptions: CalendarOptions = {
    plugins: calendarPlugins,
    initialView: 'timeGridWeek',
    locale: 'de',
    weekends: false,
    nowIndicator: false,
    allDaySlot: false,
    slotDuration: '00:15:00',
    slotLabelInterval: {hours: 1},
    slotEventOverlap: false,
    slotMinTime: '08:00:00',
    slotMaxTime: '22:00:00',
    headerToolbar: false,
    selectMirror: true,
    selectMinDistance: 10,
    longPressDelay: 400,
    eventBackgroundColor: colors.backgroundColor,
    eventBorderColor: colors.borderColor,
    eventTextColor: colors.textColor,
    unselectCancel: '.unselectable'
}

const longWeekday: CalendarOptions['dayHeaderFormat'] = {weekday: 'long'}
const shortWeekday: CalendarOptions['dayHeaderFormat'] = {weekday: 'short'}
const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr']

/** 1 (Monday) to 5 (Friday) */
type Weekday = number

@Component({
    selector: 'lwm-abstract-timetable-view',
    templateUrl: './abstract-timetable-view.component.html',
    styleUrls: ['./abstract-timetable-view.component.scss'],
    providers: [LWMDateAdapter.defaultProviders(), germanDatepicker],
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
export class AbstractTimetableViewComponent {
    // TODO draw timetable entries from labworks which take place in the same semester

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly canEdit = input<boolean>()

    readonly timeSelected = output<{start: Date; end: Date}>()
    readonly entryClick = output<number>()
    readonly timeChange = output<{index: number; start: Date; end: Date}>()

    readonly timetable = input.required<Readonly<TimetableAtom>>()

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

    // FullCalendar diffs each option by reference in ngDoCheck. The callbacks are stable
    // class members, thus only the events change if the timetable changes.
    readonly calendarOptions = computed<CalendarOptions>(() => {
        const canEdit = this.canEdit()
        const options: CalendarOptions = {
            ...staticCalendarOptions,
            dayHeaderFormat: this.phone() ? shortWeekday : longWeekday,
            selectable: canEdit,
            editable: canEdit,
            events: makeCalendarEvents(this.timetable())
        }

        if (canEdit) {
            options.selectAllow = this.onSelectAllow
            options.select = this.onSelect
            options.eventClick = this.onEventClick
            options.eventDrop = this.onTimeChange
            options.eventResize = this.onTimeChange
        }

        return options
    })

    constructor() {
        fitCalendar(this.calendar)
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

    private onSelectAllow: AllowFunc = ({start, end}) => isValidTimetableEntry(start, end)

    private onSelect = ({start, end}: DateSelectArg) => this.timeSelected.emit({start, end})

    private onEventClick = ({event}: EventClickArg) => this.entryClick.emit(Number(event.id))

    private onTimeChange = (arg: EventDropArg | EventResizeDoneArg) => {
        const {id, start, end} = arg.event
        // Alt-drag requests a copy, which the timetable does not support.
        const copy = 'delta' in arg && arg.jsEvent.altKey
        if (copy || !start || !end || !isValidTimetableEntry(start, end)) {
            arg.revert()
            return
        }
        this.timeChange.emit({index: Number(id), start, end})
    }
}
