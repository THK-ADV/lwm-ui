import {Component, computed, input, signal, viewChild} from '@angular/core'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {CalendarOptions, CustomButtonInput} from '@fullcalendar/core'
import {injectPhone} from '../../utils/breakpoints'
import {
    calendarPlugins,
    noEventsText,
    phoneCalendar,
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
    locale: 'de',
    weekends: false,
    firstDay: 1,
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
    // the view chosen via the custom month/list buttons. undefined keeps the titles provided by the caller
    private readonly titleView = signal<CalendarView | undefined>(this.phone() ? 'list' : undefined)
    private readonly initialView = this.phone() ? 'listMonth' : 'dayGridMonth'

    readonly allDates = computed<ScheduleEntryEvent[]>(() => {
        const view = this.titleView() ?? (this.phone() ? 'month' : undefined)
        const dates: ScheduleEntryEvent[] = this.dates().concat(makeBlacklistEvents(this.timetable().localBlacklist))

        return view ? dates.map(d => this.withTitle(view, d)) : dates
    })

    // kept in its own computed, so that the reference only changes if the labwork changes
    private readonly validRange = computed(() => ({
        start: this.labwork().semester.start,
        end: this.labwork().semester.end
    }))

    private readonly customButtons: Record<string, CustomButtonInput> = {
        labworkStart: {
            text: 'Praktikumsbeginn',
            click: () => this.showLabworkStartDate()
        },
        month: {text: 'Monat', click: () => this.titleView.set('month')},
        list: {text: 'Liste', click: () => this.titleView.set('list')}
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
        syncCalendarView(this.calendar, this.titleView, this.phone)
    }

    showLabworkStartDate = () => this.calendar().getApi().gotoDate(this.timetable().start)

    private withTitle(view: CalendarView, event: ScheduleEntryEvent): ScheduleEntryEvent {
        const props = event.extendedProps
        if (!props) return event
        // A day of the month view is too narrow on phones for more than the group.
        const short = view === 'month' && this.phone()
        return {...event, title: short ? `Grp. ${props.group.label}` : scheduleEntryEventTitleShort(view, props)}
    }
}
