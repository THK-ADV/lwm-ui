import {Component, DestroyRef, OnInit, computed, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {DashboardService} from '../../services/dashboard.service'
import {StudentDashboard} from '../../models/dashboard.model'
import {distinctBy, filterIsDefined, subscribe} from '../../utils/functions'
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
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [StudentDashboardApplicationComponent, DashboardCalLegendComponent, StudentDashboardCalComponent, StudentDashboardEvalsComponent]
})
export class StudentDashboardComponent implements OnInit {
    private readonly service = inject(DashboardService)
    private readonly router = inject(Router)
    private readonly route = inject(ActivatedRoute)
    private readonly destroyRef = inject(DestroyRef)

    readonly dashboard = signal<StudentDashboard | undefined>(undefined)
    readonly courses = computed<CourseAtom[]>(() => {
        const d = this.dashboard()
        return d ? this.dashboardCourses(d) : []
    })

    ngOnInit() {
        subscribe(
            this.service.getStudentDashboard({attribute: 'entriesSinceNow', value: 'false'}).pipe(takeUntilDestroyed(this.destroyRef)),
            d => this.dashboard.set(d)
        )
    }

    private dashboardCourses = (d: StudentDashboard): CourseAtom[] => {
        const sCourses = distinctBy(d.scheduleEntries, s => s.labwork.course.id)
            .map(a => a.labwork.course)
        const rCourses = distinctBy(d.reportCardEntries, ([e]) => e.labwork.course)
            .map(([e]) => d.labworkApplications.find(_ => _.labwork.course.id === e.labwork.course)?.labwork?.course)

        return sCourses.concat(filterIsDefined(rCourses))
    }

    routeToReportCards = (course: CourseAtom) => {
        const app = this.dashboard()?.labworkApplications.find(a => a.labwork.course.id === course.id)

        if (!app) { // students can only route to their report-cards. thus, an applicant must exists.
            return
        }

        this.router.navigate(
            [`reportCards/labworks/${app.labwork.id}/students/${app.applicant.id}`,],
            {relativeTo: this.route}
        )
    }
}
