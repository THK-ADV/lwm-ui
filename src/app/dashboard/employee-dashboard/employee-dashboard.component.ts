import {Component, computed, inject, signal} from '@angular/core'
import {toObservable, toSignal} from '@angular/core/rxjs-interop'
import {MatSlideToggle} from '@angular/material/slide-toggle'
import {ActivatedRoute, Router} from '@angular/router'
import {catchError, EMPTY, switchMap} from 'rxjs'
import {DashboardService} from '../../services/dashboard.service'
import {firstByKey} from '../../utils/group-by'
import {DashboardCalendarComponent} from '../dashboard-calendar/dashboard-calendar.component'
import {DashboardCalLegendComponent} from '../dashboard-cal-legend/dashboard-cal-legend.component'

@Component({
    selector: 'app-employee-dashboard',
    templateUrl: './employee-dashboard.component.html',
    styleUrls: ['./employee-dashboard.component.scss'],
    imports: [MatSlideToggle, DashboardCalLegendComponent, DashboardCalendarComponent]
})
export class EmployeeDashboardComponent {
    private readonly service = inject(DashboardService)
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)

    readonly ownEntriesOnly = signal(true)
    readonly dashboard = toSignal(
        toObservable(this.ownEntriesOnly).pipe(
            switchMap(own => this.service.getEmployeeDashboard(own).pipe(catchError(() => EMPTY)))
        )
    )
    readonly courses = computed(() => {
        const entries = firstByKey(this.dashboard()?.scheduleEntries ?? [], entry => entry.labwork.course.id)
        return Array.from(entries.values(), entry => entry.labwork.course)
    })

    routeToCourse(id: string) {
        void this.router.navigate(['courses', id], {relativeTo: this.route})
    }
}
