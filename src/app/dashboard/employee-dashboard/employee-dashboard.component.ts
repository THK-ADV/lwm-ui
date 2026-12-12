import {Component, DestroyRef, OnInit, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {DashboardService} from '../../services/dashboard.service'
import {ActivatedRoute, Router} from '@angular/router'
import {ScheduleEntryAtom} from '../../models/schedule-entry.model'
import {subscribe} from '../../utils/functions'
import {CourseAtom} from '../../models/course.model'
import {CalendarView, ScheduleEntryEvent, scheduleEntryEventTitleLong} from '../../labwork-chain/schedule/view/schedule-view-model'
import {colorForCourse} from '../../utils/course-colors'
import {whiteColor} from '../../utils/colors'
import {Time} from '../../models/time.model'
import {firstByKey} from '../../utils/group-by'
import {Semester} from '../../models/semester.model'
import {DashboardCalendarComponent} from '../dashboard-calendar/dashboard-calendar.component'
import {DashboardCalLegendComponent} from '../dashboard-cal-legend/dashboard-cal-legend.component'
import {DashboardCalendarSettingsComponent} from '../dashboard-calendar-settings/dashboard-calendar-settings.component'

export const employeeDashboardScheduleEntryEvents = (scheduleEntries: ScheduleEntryAtom[]): ScheduleEntryEvent<ScheduleEntryAtom>[] => {
    const go = (e: ScheduleEntryAtom): ScheduleEntryEvent<ScheduleEntryAtom> => {
        const backgroundColor = colorForCourse(e.labwork.course.id)
        const foregroundColor = whiteColor()

        return {
            allDay: false,
            start: Time.withNewDate(e.date, e.start).date,
            end: Time.withNewDate(e.date, e.end).date,
            title: scheduleEntryEventTitleLong('month', e),
            borderColor: backgroundColor,
            backgroundColor: backgroundColor,
            textColor: foregroundColor,
            extendedProps: e
        }
    }

    return scheduleEntries.map(go)
}

@Component({
    selector: 'app-employee-dashboard',
    templateUrl: './employee-dashboard.component.html',
    styleUrls: ['./employee-dashboard.component.scss'],
    imports: [DashboardCalendarSettingsComponent, DashboardCalLegendComponent, DashboardCalendarComponent]
})
export class EmployeeDashboardComponent implements OnInit {
    private readonly dashboardService = inject(DashboardService)
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)
    private readonly destroyRef = inject(DestroyRef)

    readonly semester = signal<Semester | undefined>(undefined)
    readonly entries = signal<ScheduleEntryEvent<ScheduleEntryAtom>[]>([])
    readonly currentCourses = signal<CourseAtom[]>([])

    ngOnInit() {
        this.fetchDashboard(true)
    }

    eventTitleFor = (view: CalendarView, e: Readonly<ScheduleEntryEvent<ScheduleEntryAtom>>) =>
        e.extendedProps && scheduleEntryEventTitleLong(view, e.extendedProps) || e.title

    onEventClick = (event: ScheduleEntryEvent<ScheduleEntryAtom>) => {
        if (!event.extendedProps) {
            return
        }

        this.router.navigate(
            [`courses/${event.extendedProps.labwork.course.id}/scheduleEntries/${event.extendedProps.id}`],
            {relativeTo: this.route}
        )
    }

    fetchDashboard = (ownEntriesOnly: boolean) => {
        subscribe(
            this.dashboardService.getEmployeeDashboard(
                {
                    attribute: 'ownEntriesOnly',
                    value: ownEntriesOnly.toString()
                },
                {
                    attribute: 'entriesSinceNow',
                    value: 'false'
                }
            ).pipe(takeUntilDestroyed(this.destroyRef)),
            dashboard => {
                this.semester.set(dashboard.semester)
                this.entries.set(employeeDashboardScheduleEntryEvents(dashboard.scheduleEntries))
                const courses = firstByKey(dashboard.scheduleEntries, entry => entry.labwork.course.id)
                this.currentCourses.set(Array.from(courses.values(), entry => entry.labwork.course))
            })
    }

    routeToCourse = (course: CourseAtom) => {
        this.router.navigate(
            [`courses/${course.id}`],
            {relativeTo: this.route}
        )
    }
}
