import {Component, computed, inject} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {DashboardService} from '../../services/dashboard.service'
import {firstByKey} from '../../utils/group-by'
import {CourseRef} from '../../models/course.model'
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
        firstByKey(this.dashboard()?.labworkApplications ?? [], app => app.labwork.course)
    )
    readonly courses = computed(() => {
        const dashboard = this.dashboard()
        if (!dashboard) return []

        const distinctCourses = (labworks: readonly {course: CourseRef}[]) =>
            Array.from(firstByKey(labworks, labwork => labwork.course.id).values(), labwork => labwork.course)
        return [
            ...distinctCourses(dashboard.schedules),
            ...distinctCourses(dashboard.reportCards).filter(course => this.applications().has(course.id))
        ]
    })

    routeToReportCards = (course: CourseRef) => {
        const app = this.applications().get(course.id)
        const student = this.dashboard()?.user
        if (!app || !student) return

        void this.router.navigate([`reportCards/labworks/${app.labwork.id}/students/${student.id}`], {
            relativeTo: this.route
        })
    }
}
