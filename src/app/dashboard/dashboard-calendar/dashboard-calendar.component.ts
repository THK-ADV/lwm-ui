import {Component, computed, inject, input, signal, viewChild} from '@angular/core'
import {ActivatedRoute, Router} from '@angular/router'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {CalendarOptions, EventInput} from '@fullcalendar/core'
import {DashboardReportCard, DashboardSchedule, DashboardSemester} from '../../models/dashboard.model'
import {calendarRange, TimeRange} from '../../models/time.model'
import {injectPhone} from '../../utils/breakpoints'
import {
    calendarPlugins,
    noEventsText,
    phoneCalendar,
    syncCalendarView,
    wideCalendar
} from '../../utils/calendar-plugins'
import {whiteColor} from '../../utils/colors'
import {colorForCourse} from '../../utils/course-colors'

type CalendarView = 'month' | 'list'

function calendarEvent(slot: TimeRange, courseId: string, title: string, path: string): EventInput {
    const backgroundColor = colorForCourse(courseId)
    return {
        allDay: false,
        ...calendarRange(slot),
        title,
        borderColor: backgroundColor,
        backgroundColor,
        textColor: whiteColor(),
        extendedProps: {path}
    }
}

function reportCardTitle(
    view: CalendarView,
    {label, group}: DashboardReportCard,
    entry: DashboardReportCard['entries'][number]
): string {
    const title = `#${entry.assignmentIndex + 1} ${label} in ${entry.room}`
    return view === 'month'
        ? title + (group ? ` (Grp. ${group})` : '')
        : `${title}: ${entry.label}` + (group ? ` Gruppe ${group}` : '')
}

function scheduleTitle(
    view: CalendarView,
    {label}: DashboardSchedule,
    entry: DashboardSchedule['entries'][number]
): string {
    const title = `${label} in ${entry.room} (Grp. ${entry.group})`
    return view === 'month' ? title : `${title}: ${entry.supervisors ?? ''}`
}

@Component({
    selector: 'lwm-dashboard-calendar',
    templateUrl: './dashboard-calendar.component.html',
    imports: [FullCalendarModule]
})
export class DashboardCalendarComponent {
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)
    private readonly calendar = viewChild.required(FullCalendarComponent)
    private readonly phone = injectPhone()
    private readonly view = signal<CalendarView>(this.phone() ? 'list' : 'month')

    readonly semester = input.required<DashboardSemester>()
    readonly schedules = input.required<DashboardSchedule[]>()
    readonly reportCards = input<DashboardReportCard[]>([])
    readonly studentId = input<string>()

    private readonly events = computed(() => {
        const view = this.view()
        // A day of the month view is too narrow on phones for more than the course.
        const short = view === 'month' && this.phone()
        return [
            ...this.reportCards().flatMap(card =>
                card.entries.map(entry =>
                    calendarEvent(
                        entry,
                        card.course.id,
                        short ? card.course.abbreviation : reportCardTitle(view, card, entry),
                        `reportCards/labworks/${card.id}/students/${this.studentId()}`
                    )
                )
            ),
            ...this.schedules().flatMap(schedule =>
                schedule.entries.map(entry =>
                    calendarEvent(
                        entry,
                        schedule.course.id,
                        short ? schedule.course.abbreviation : scheduleTitle(view, schedule, entry),
                        `/e/courses/${schedule.course.id}/scheduleEntries/${entry.id}`
                    )
                )
            )
        ]
    })

    // Keep FullCalendar's configuration stable when only the events change.
    private readonly options: CalendarOptions = {
        plugins: calendarPlugins,
        initialView: this.phone() ? 'listMonth' : 'dayGridMonth',
        locale: 'de',
        weekends: false,
        firstDay: 1,
        noEventsText,
        headerToolbar: {left: 'month list today', center: 'title', right: 'prev next'},
        eventTimeFormat: {hour: '2-digit', minute: '2-digit', omitZeroMinute: false, meridiem: false},
        customButtons: {
            today: {text: 'Heute', click: () => this.calendar().getApi().today()},
            month: {text: 'Monat', click: () => this.view.set('month')},
            list: {text: 'Liste', click: () => this.view.set('list')}
        },
        eventClick: ({event}) => void this.router.navigate([event.extendedProps.path], {relativeTo: this.route})
    }

    // Reloading the entries of the same semester must not reset the calendar's date range.
    private readonly validRange = computed(() => ({start: this.semester().start, end: this.semester().end}), {
        equal: (a, b) => a.start === b.start && a.end === b.end
    })
    readonly calendarOptions = computed<CalendarOptions>(() => ({
        ...this.options,
        ...(this.phone() ? phoneCalendar : wideCalendar),
        validRange: this.validRange(),
        events: this.events()
    }))

    constructor() {
        syncCalendarView(this.calendar, this.view, this.phone)
    }
}
