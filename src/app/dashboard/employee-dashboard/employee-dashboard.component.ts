import {Component, computed, inject, signal} from '@angular/core'
import {toObservable, toSignal} from '@angular/core/rxjs-interop'
import {MatSlideToggle} from '@angular/material/slide-toggle'
import {catchError, EMPTY, of, switchMap, tap} from 'rxjs'
import {DashboardService} from '../../services/dashboard.service'
import {firstByKey} from '../../utils/group-by'
import {DashboardCalendarComponent} from '../dashboard-calendar/dashboard-calendar.component'
import {NextAppointmentsComponent} from '../next-appointments/next-appointments.component'
import {semesterAppointments} from '../appointments'
import {DashboardCalLegendComponent} from '../dashboard-cal-legend/dashboard-cal-legend.component'

@Component({
    selector: 'app-employee-dashboard',
    templateUrl: './employee-dashboard.component.html',
    styleUrls: ['./employee-dashboard.component.scss'],
    imports: [MatSlideToggle, NextAppointmentsComponent, DashboardCalLegendComponent, DashboardCalendarComponent]
})
export class EmployeeDashboardComponent {
    private readonly service = inject(DashboardService)

    readonly ownEntriesOnly = signal(true)
    private shown?: boolean
    /** Null if it could not be loaded */
    readonly dashboard = toSignal(
        toObservable(this.ownEntriesOnly).pipe(
            switchMap(own =>
                own === this.shown
                    ? EMPTY
                    : this.service.getEmployeeDashboard(own).pipe(
                          tap(() => (this.shown = own)),
                          catchError(() => {
                              if (this.shown === undefined) return of(null)
                              // The page still shows the previous appointments, and so must the switch.
                              this.ownEntriesOnly.set(this.shown)
                              return EMPTY
                          })
                      )
            )
        )
    )
    readonly courses = computed(() => {
        const schedules = firstByKey(this.dashboard()?.schedules ?? [], schedule => schedule.course.id)
        return Array.from(schedules.values(), schedule => schedule.course)
    })

    readonly appointments = computed(() => semesterAppointments(this.dashboard()?.schedules ?? []))
}
