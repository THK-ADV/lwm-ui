import {Component, computed, input, signal, viewChild} from '@angular/core'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {CalendarOptions, CustomButtonInput} from '@fullcalendar/core'
import deLocale from '@fullcalendar/core/locales/de'
import {injectPhone} from '../../utils/breakpoints'
import {
    calendarPlugins,
    noEventsText,
    phoneCalendar,
    semesterRange,
    syncCalendarView,
    wideCalendar
} from '../../utils/calendar-plugins'
import {LabworkAtom} from '../../models/labwork.model'
import {TimetableAtom} from '../../models/timetable'
import {
    CalendarView,
    makeBlacklistEvents,
    ScheduleEntryEvent,
    scheduleEntryEventTitleShort
} from '../schedule/view/schedule-view-model'

// Stable references, otherwise FullCalendar resets the options.
const staticCalendarOptions: CalendarOptions = {
    plugins: calendarPlugins,
    locale: deLocale,
    weekends: false,
    headerToolbar: {
        left: 'month list labworkStart',
        center: 'title',
        right: 'prev,next'
    },
    eventTimeFormat: {hour: '2-digit', minute: '2-digit'},
    noEventsText
}

@Component({
    selector: 'lwm-abstract-schedule-view',
    templateUrl: './abstract-schedule-view.component.html',
    imports: [FullCalendarModule]
})
export class AbstractScheduleViewComponent {
    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()

    readonly dates = input.required<ScheduleEntryEvent[]>()

    readonly calendar = viewChild.required<FullCalendarComponent>('calendar')

    private readonly phone = injectPhone()
    private readonly view = signal<CalendarView>(this.phone() ? 'list' : 'month')
    private readonly initialView = this.phone() ? 'listMonth' : 'dayGridMonth'

    readonly allDates = computed<ScheduleEntryEvent[]>(() => {
        const dates = this.dates().concat(makeBlacklistEvents(this.timetable().localBlacklist))
        // The month view on wide screens keeps the titles provided by the caller.
        return this.view() === 'list' || this.phone() ? dates.map(this.withTitle) : dates
    })

    // kept in its own computed, so that the reference only changes if the labwork changes
    private readonly validRange = computed(() => {
        const {start, end} = this.labwork().semester
        return semesterRange(start, end)
    })

    private readonly customButtons: Record<string, CustomButtonInput> = {
        labworkStart: {
            text: 'Praktikumsbeginn',
            click: () => this.showLabworkStartDate()
        },
        month: {text: 'Monat', click: () => this.view.set('month')},
        list: {text: 'Liste', click: () => this.view.set('list')}
    }

    readonly calendarOptions = computed<CalendarOptions>(() => ({
        ...staticCalendarOptions,
        ...(this.phone() ? phoneCalendar : wideCalendar),
        initialView: this.initialView,
        customButtons: this.customButtons,
        validRange: this.validRange(),
        initialDate: this.timetable().start,
        events: this.allDates()
    }))

    constructor() {
        syncCalendarView(this.calendar, this.view, this.phone)
    }

    showLabworkStartDate = () => this.calendar().getApi().gotoDate(this.timetable().start)

    private readonly withTitle = (event: ScheduleEntryEvent): ScheduleEntryEvent => {
        const props = event.extendedProps
        if (!props) return event
        // A day of the month view is too narrow on phones for more than the group.
        const title = this.view() === 'list' ? scheduleEntryEventTitleShort('list', props) : `Grp. ${props.group.label}`
        return {...event, title}
    }
}
