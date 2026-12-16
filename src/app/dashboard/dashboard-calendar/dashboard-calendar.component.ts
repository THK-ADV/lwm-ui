import {Component, computed, inject, input, signal, viewChild} from '@angular/core'
import {ActivatedRoute, Router} from '@angular/router'
import {FullCalendarComponent, FullCalendarModule} from '@fullcalendar/angular'
import {CalendarOptions, EventInput} from '@fullcalendar/core'
import {CalendarView, scheduleEntryEventTitleLong} from '../../labwork-chain/schedule/view/schedule-view-model'
import {DashboardGroupLabel, StudentDashboard} from '../../models/dashboard.model'
import {latestReportCardReschedule} from '../../models/report-card-entry-reschedules.model'
import {ReportCardEntryAtom} from '../../models/report-card-entry.model'
import {ScheduleEntryAtom} from '../../models/schedule-entry.model'
import {Semester} from '../../models/semester.model'
import {calendarRange, TimeRange} from '../../models/time.model'
import {calendarPlugins} from '../../utils/calendar-plugins'
import {whiteColor} from '../../utils/colors'
import {colorForCourse} from '../../utils/course-colors'
import {firstByKey} from '../../utils/group-by'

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

@Component({
    selector: 'lwm-dashboard-calendar',
    templateUrl: './dashboard-calendar.component.html',
    imports: [FullCalendarModule]
})
export class DashboardCalendarComponent {
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)
    private readonly calendar = viewChild.required(FullCalendarComponent)
    private readonly view = signal<CalendarView>('month')

    readonly semester = input.required<Semester>()
    readonly scheduleEntries = input.required<ScheduleEntryAtom[]>()
    readonly reportCardEntries = input<StudentDashboard['reportCardEntries']>([])
    readonly groups = input<DashboardGroupLabel[]>([])

    private readonly groupsByLabwork = computed(() => firstByKey(this.groups(), group => group.labworkId))

    private reportTitle(entry: ReportCardEntryAtom): string {
        const group = this.groupsByLabwork().get(entry.labwork.id)
        const title = `#${entry.assignmentIndex + 1} ${entry.labwork.label} in ${entry.room.label}`
        return this.view() === 'month'
            ? title + (group ? ` (Grp. ${group.groupLabel})` : '')
            : `${title}: ${entry.label}` + (group ? ` Gruppe ${group.groupLabel}` : '')
    }

    private readonly events = computed(() => [
        ...this.reportCardEntries().map(([entry, moves]) =>
            calendarEvent(
                latestReportCardReschedule(moves) ?? entry,
                entry.labwork.course,
                this.reportTitle(entry),
                `reportCards/labworks/${entry.labwork.id}/students/${entry.student.id}`
            )
        ),
        ...this.scheduleEntries().map(entry =>
            calendarEvent(
                entry,
                entry.labwork.course.id,
                scheduleEntryEventTitleLong(this.view(), entry),
                `courses/${entry.labwork.course.id}/scheduleEntries/${entry.id}`
            )
        )
    ])

    // Keep FullCalendar's configuration stable when only the events change.
    private readonly options: CalendarOptions = {
        plugins: calendarPlugins,
        initialView: 'dayGridMonth',
        locale: 'de',
        editable: true,
        weekends: false,
        firstDay: 1,
        weekNumbers: true,
        headerToolbar: {left: 'month list today', center: 'title', right: 'prev next'},
        dayHeaderFormat: {weekday: 'long'},
        eventTimeFormat: {hour: '2-digit', minute: '2-digit', omitZeroMinute: false, meridiem: false},
        customButtons: {
            today: {text: 'Heute', click: () => this.calendar().getApi().today()},
            month: {text: 'Monat', click: () => this.changeView('month')},
            list: {text: 'Liste', click: () => this.changeView('list')}
        },
        eventClick: ({event}) => void this.router.navigate([event.extendedProps.path], {relativeTo: this.route})
    }

    private readonly validRange = computed(() => ({start: this.semester().start, end: this.semester().end}))
    readonly calendarOptions = computed<CalendarOptions>(() => ({
        ...this.options,
        validRange: this.validRange(),
        events: this.events()
    }))

    private changeView(view: CalendarView) {
        this.view.set(view)
        this.calendar()
            .getApi()
            .changeView(view === 'month' ? 'dayGridMonth' : 'listWeek')
    }
}
