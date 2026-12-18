import {Component, computed, inject} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {MatIcon} from '@angular/material/icon'
import {ActivatedRoute, RouterLink} from '@angular/router'
import {catchError, of} from 'rxjs'
import {ApplicationListComponent} from '../../application-list/application-list.component'
import {DashboardReportCard} from '../../models/dashboard.model'
import {calendarRange, compareByEnd} from '../../models/time.model'
import {DashboardService} from '../../services/dashboard.service'
import {firstByKey} from '../../utils/group-by'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {injectNow} from '../../utils/now'
import {reportCardPath, semesterAppointments} from '../appointments'
import {DashboardCalendarComponent} from '../dashboard-calendar/dashboard-calendar.component'
import {NextAppointmentsComponent} from '../next-appointments/next-appointments.component'

function describeProgress({entries}: DashboardReportCard, now: Date) {
    const ahead = entries.filter(entry => calendarRange(entry).end > now).sort(compareByEnd)
    if (!entries.length) return 'Noch keine Termine'
    if (!ahead.length) return 'Alle Termine vorbei'
    const [next] = ahead
    const when = `${format(next.date, 'dd.MM.yyyy')}, ${formatTime(next.start, 'HH:mm')} Uhr`
    return `Termin ${entries.length - ahead.length + 1} von ${entries.length} am ${when}`
}

@Component({
    selector: 'app-student-dashboard',
    templateUrl: './student-dashboard.component.html',
    styleUrls: ['./student-dashboard.component.scss'],
    imports: [ApplicationListComponent, NextAppointmentsComponent, DashboardCalendarComponent, MatIcon, RouterLink]
})
export class StudentDashboardComponent {
    private readonly service = inject(DashboardService)
    private readonly now = injectNow()
    protected readonly route = inject(ActivatedRoute)

    /** Null if it could not be loaded */
    readonly dashboard = toSignal(this.service.getStudentDashboard().pipe(catchError(() => of(null))))
    readonly appointments = computed(() => {
        const dashboard = this.dashboard()
        return dashboard ? semesterAppointments(dashboard.schedules, dashboard.reportCards, dashboard.user.id) : []
    })
    readonly running = computed(() => {
        const dashboard = this.dashboard()
        if (!dashboard) return []
        return Array.from(firstByKey(dashboard.reportCards, card => card.id).values(), card => ({
            id: card.id,
            label: card.label,
            path: reportCardPath(card, dashboard.user.id),
            progress: describeProgress(card, this.now())
        }))
    })
}
