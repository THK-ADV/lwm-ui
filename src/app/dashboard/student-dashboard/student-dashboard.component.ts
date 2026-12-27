import {Component, computed, inject} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {DashboardService} from '../../services/dashboard.service'
import {firstByKey} from '../../utils/group-by'
import {CourseRef} from '../../models/course.model'
import {MatButton} from '@angular/material/button'
import {ActivatedRoute, Router} from '@angular/router'
import {DashboardCalendarComponent} from '../dashboard-calendar/dashboard-calendar.component'
import {DashboardCalLegendComponent} from '../dashboard-cal-legend/dashboard-cal-legend.component'
import {ApplicationListComponent} from '../../application-list/application-list.component'

@Component({
    selector: 'app-student-dashboard',
    templateUrl: './student-dashboard.component.html',
    imports: [MatButton, ApplicationListComponent, DashboardCalLegendComponent, DashboardCalendarComponent]
})
export class StudentDashboardComponent {
    private readonly service = inject(DashboardService)
    private readonly router = inject(Router)
    private readonly route = inject(ActivatedRoute)

    readonly request = rxResource({stream: () => this.service.getStudentDashboard()})
    readonly dashboard = computed(() => (this.request.hasValue() ? this.request.value() : undefined))
    private readonly reportCards = computed(() =>
        firstByKey(this.dashboard()?.reportCards ?? [], card => card.course.id)
    )
    readonly courses = computed(() => {
        const dashboard = this.dashboard()
        if (!dashboard) return []

        return [
            ...Array.from(firstByKey(dashboard.schedules, s => s.course.id).values(), s => s.course),
            ...Array.from(this.reportCards().values(), card => card.course)
        ]
    })

    routeToReportCards = (course: CourseRef) => {
        const card = this.reportCards().get(course.id)
        const student = this.dashboard()?.user
        if (!card || !student) return

        void this.router.navigate([`reportCards/labworks/${card.id}/students/${student.id}`], {
            relativeTo: this.route
        })
    }
}
