import {Component, computed, inject, linkedSignal, signal} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {MatButton} from '@angular/material/button'
import {MatSlideToggle} from '@angular/material/slide-toggle'
import {ActivatedRoute, Router} from '@angular/router'
import {EmployeeDashboard} from '../../models/dashboard.model'
import {DashboardService} from '../../services/dashboard.service'
import {firstByKey} from '../../utils/group-by'
import {DashboardCalendarComponent} from '../dashboard-calendar/dashboard-calendar.component'
import {DashboardCalLegendComponent} from '../dashboard-cal-legend/dashboard-cal-legend.component'

@Component({
    selector: 'app-employee-dashboard',
    templateUrl: './employee-dashboard.component.html',
    styleUrls: ['./employee-dashboard.component.scss'],
    imports: [MatButton, MatSlideToggle, DashboardCalLegendComponent, DashboardCalendarComponent]
})
export class EmployeeDashboardComponent {
    private readonly service = inject(DashboardService)
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)

    readonly ownEntriesOnly = signal(true)
    readonly request = rxResource({
        params: this.ownEntriesOnly,
        stream: ({params: own}) => this.service.getEmployeeDashboard(own)
    })
    // The calendar stays visible until the other appointments arrive.
    readonly dashboard = linkedSignal<EmployeeDashboard | undefined, EmployeeDashboard | undefined>({
        source: () => (this.request.hasValue() ? this.request.value() : undefined),
        computation: (current, previous) => current ?? previous?.value
    })
    readonly courses = computed(() => {
        const schedules = firstByKey(this.dashboard()?.schedules ?? [], schedule => schedule.course.id)
        return Array.from(schedules.values(), schedule => schedule.course)
    })

    routeToCourse(id: string) {
        void this.router.navigate(['courses', id], {relativeTo: this.route})
    }
}
