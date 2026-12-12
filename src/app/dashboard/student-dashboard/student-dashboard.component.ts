import {Component, DestroyRef, OnInit, computed, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {DashboardService} from '../../services/dashboard.service'
import {StudentDashboard} from '../../models/dashboard.model'
import {firstByKey} from '../../utils/group-by'
import {subscribe} from '../../utils/functions'
import {CourseAtom} from '../../models/course.model'
import {ActivatedRoute, Router} from '@angular/router'
import {StudentDashboardEvalsComponent} from './student-dashboard-evals/student-dashboard-evals.component'
import {StudentDashboardCalComponent} from './student-dashboard-cal/student-dashboard-cal.component'
import {DashboardCalLegendComponent} from '../dashboard-cal-legend/dashboard-cal-legend.component'
import {StudentDashboardApplicationComponent} from './student-dashboard-application/student-dashboard-application.component'

@Component({
    selector: 'app-student-dashboard',
    templateUrl: './student-dashboard.component.html',
    styleUrls: ['./student-dashboard.component.scss'],
    imports: [StudentDashboardApplicationComponent, DashboardCalLegendComponent, StudentDashboardCalComponent, StudentDashboardEvalsComponent]
})
export class StudentDashboardComponent implements OnInit {
    private readonly service = inject(DashboardService)
    private readonly router = inject(Router)
    private readonly route = inject(ActivatedRoute)
    private readonly destroyRef = inject(DestroyRef)

    readonly dashboard = signal<StudentDashboard | undefined>(undefined)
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

    ngOnInit() {
        subscribe(
            this.service.getStudentDashboard({attribute: 'entriesSinceNow', value: 'false'}).pipe(takeUntilDestroyed(this.destroyRef)),
            d => this.dashboard.set(d)
        )
    }

    routeToReportCards = (course: CourseAtom) => {
        const app = this.applications().get(course.id)

        if (!app) {
            return
        }

        this.router.navigate(
            [`reportCards/labworks/${app.labwork.id}/students/${app.applicant.id}`,],
            {relativeTo: this.route}
        )
    }
}
