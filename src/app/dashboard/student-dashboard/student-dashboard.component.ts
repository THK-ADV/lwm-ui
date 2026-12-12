import {Component, computed, inject} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {DashboardService} from '../../services/dashboard.service'
import {firstByKey} from '../../utils/group-by'
import {CourseAtom} from '../../models/course.model'
import {ActivatedRoute, Router} from '@angular/router'
import {DashboardCalendarComponent} from '../dashboard-calendar/dashboard-calendar.component'
import {DashboardCalLegendComponent} from '../dashboard-cal-legend/dashboard-cal-legend.component'
import {ApplicationListComponent} from '../../application-list/application-list.component'
import {catchError, EMPTY} from 'rxjs'

@Component({
    selector: 'app-student-dashboard',
    templateUrl: './student-dashboard.component.html',
    styleUrls: ['./student-dashboard.component.scss'],
    imports: [ApplicationListComponent, DashboardCalLegendComponent, DashboardCalendarComponent]
})
export class StudentDashboardComponent {
    private readonly service = inject(DashboardService)
    private readonly router = inject(Router)
    private readonly route = inject(ActivatedRoute)

    readonly dashboard = toSignal(this.service.getStudentDashboard().pipe(catchError(() => EMPTY)))
    private readonly applications = computed(() =>
        firstByKey(this.dashboard()?.labworkApplications ?? [], app => app.labwork.course.id)
    )
    readonly courses = computed(() => {
        const dashboard = this.dashboard()
        if (!dashboard) return []

        const schedule = firstByKey(dashboard.scheduleEntries, entry => entry.labwork.course.id)
        const courses = Array.from(schedule.values(), entry => entry.labwork.course)
        const applications = this.applications()
        const reports = new Set(dashboard.reportCardEntries.map(([entry]) => entry.labwork.course))
        for (const id of reports) {
            const app = applications.get(id)
            if (app) courses.push(app.labwork.course)
        }
        return courses
    })

    routeToReportCards = (course: CourseAtom) => {
        const app = this.applications().get(course.id)

        if (!app) {
            return
        }

        this.router.navigate(
            [`reportCards/labworks/${app.labwork.id}/students/${app.applicant.id}`],
            {relativeTo: this.route}
        )
    }
}
