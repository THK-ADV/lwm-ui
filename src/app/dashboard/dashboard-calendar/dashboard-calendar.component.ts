import {Component, computed, inject, input, signal, viewChild} from '@angular/core'
import {ActivatedRoute, Router} from '@angular/router'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {CalendarOptions, EventInput} from '@fullcalendar/core'
import deLocale from '@fullcalendar/core/locales/de'
import {DashboardReportCard, DashboardSchedule, DashboardSemester} from '../../models/dashboard.model'
import {calendarRange, TimeRange} from '../../models/time.model'
import {injectPhone} from '../../utils/breakpoints'
import {
    calendarPlugins,
    noEventsText,
    phoneCalendar,
    semesterRange,
    syncCalendarView,
    wideCalendar
} from '../../utils/calendar-plugins'
import {colorForCourse} from '../../utils/course-colors'
import {calendarDay} from '../../utils/http-utils'

type CalendarView = 'month' | 'list'

function calendarEvent(slot: TimeRange, courseId: string, title: string, path: string): EventInput {
    return {...calendarRange(slot), title, color: colorForCourse(courseId), extendedProps: {path}}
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
    return view === 'list' && entry.supervisors ? `${title}: ${entry.supervisors}` : title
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
        locale: deLocale,
        weekends: false,
        noEventsText,
        headerToolbar: {left: 'month list today', center: 'title', right: 'prev next'},
        eventTimeFormat: {hour: '2-digit', minute: '2-digit'},
        customButtons: {
            month: {text: 'Monat', click: () => this.view.set('month')},
            list: {text: 'Liste', click: () => this.view.set('list')}
        },
        eventClick: ({event}) => void this.router.navigate([event.extendedProps.path], {relativeTo: this.route})
    }

    readonly calendarOptions = computed<CalendarOptions>(() => ({
        ...this.options,
        ...(this.phone() ? phoneCalendar : wideCalendar),
        validRange: semesterRange(calendarDay(this.semester().start), calendarDay(this.semester().end)),
        events: this.events()
    }))

    constructor() {
        syncCalendarView(this.calendar, this.view, this.phone)
    }
}
