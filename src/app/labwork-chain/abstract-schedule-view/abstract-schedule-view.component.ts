import {Component, computed, input, signal, viewChild} from '@angular/core'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {CalendarOptions, CustomButtonInput} from '@fullcalendar/core'
import {injectPhone} from '../../utils/breakpoints'
import {
    calendarPlugins,
    eventDisplay,
    buttonHints,
    headerToolbar,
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
    scheduleEntryEventTitleShort,
    ScheduleEntryProps
} from '../schedule/view/schedule-view-model'

// options which never change. their references stay the same, so FullCalendar won't reset them
const staticCalendarOptions: CalendarOptions = {
    plugins: calendarPlugins,
    locale: 'de',
    nowIndicator: true,
    weekends: false,
    firstDay: 1,
    eventDisplay,
    buttonHints,
    headerToolbar: {...headerToolbar, end: 'labworkStart prev,next month,list'},
    buttonText: {month: 'Monat', list: 'Liste'},
    eventTimeFormat: {
        hour: '2-digit',
        minute: '2-digit',
        omitZeroMinute: false,
        meridiem: false
    },
    noEventsText
}

@Component({
    selector: 'lwm-abstract-schedule-view',
    templateUrl: './abstract-schedule-view.component.html',
    styleUrls: ['./abstract-schedule-view.component.scss'],
    imports: [FullCalendarModule]
})
export class AbstractScheduleViewComponent {
    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()

    readonly dates = input.required<ScheduleEntryEvent<ScheduleEntryProps>[]>()

    readonly calendar = viewChild.required<FullCalendarComponent>('calendar')

    private readonly phone = injectPhone()
    // the view chosen via the custom month/list buttons. undefined keeps the titles provided by the caller
    private readonly titleView = signal<CalendarView | undefined>(this.phone() ? 'list' : undefined)
    private readonly initialView = this.phone() ? 'listMonth' : 'dayGridMonth'

    readonly allDates = computed<ScheduleEntryEvent<ScheduleEntryProps>[]>(() => {
        const view = this.titleView() ?? (this.phone() ? 'month' : undefined)
        const dates: ScheduleEntryEvent<ScheduleEntryProps>[] = this.dates().concat(
            makeBlacklistEvents(this.timetable().localBlacklist)
        )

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

    // FullCalendar diffs each option by reference in ngDoCheck. Thus, only the events
    // should change if the dates or the title view change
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

    private withTitle = (
        view: CalendarView,
        d: ScheduleEntryEvent<ScheduleEntryProps>
    ): ScheduleEntryEvent<ScheduleEntryProps> => {
        const copy = {...d}

        if (copy.extendedProps) {
            // A day of the month view is too narrow on phones for more than the group.
            copy.title =
                view === 'month' && this.phone()
                    ? `Grp. ${copy.extendedProps.group.label}`
                    : scheduleEntryEventTitleShort(view, copy.extendedProps)
        }

        return copy
    }
}
