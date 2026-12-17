import {HttpParams} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {Observable} from 'rxjs'
import {map} from 'rxjs/operators'
import {DashboardReportCard, DashboardSchedule, EmployeeDashboard, StudentDashboard} from '../models/dashboard.model'
import {TimeRangeJSON} from '../models/time.model'
import {mapLastModified, mapTimeRange} from '../utils/http-utils'
import {HttpService} from './http.service'

interface EmployeeDashboardJSON extends Omit<EmployeeDashboard, 'schedules'> {
    schedules: DashboardSchedule<TimeRangeJSON>[]
}

type ApplicationJSON = Omit<StudentDashboard['labworkApplications'][number], 'lastModified'> & {lastModified: string}

interface StudentDashboardJSON extends Omit<StudentDashboard, 'schedules' | 'reportCards' | 'labworkApplications'> {
    schedules: DashboardSchedule<TimeRangeJSON>[]
    reportCards: DashboardReportCard<TimeRangeJSON>[]
    labworkApplications: ApplicationJSON[]
}

const mapEntries = <L, E extends TimeRangeJSON>(labwork: L & {entries: E[]}) => ({
    ...labwork,
    entries: labwork.entries.map(mapTimeRange)
})

@Injectable({
    providedIn: 'root'
})
export class DashboardService {
    private readonly http = inject(HttpService)

    getStudentDashboard = (): Observable<StudentDashboard> =>
        this.http.get<StudentDashboardJSON>('dashboard').pipe(
            map(dashboard => ({
                ...dashboard,
                labworkApplications: dashboard.labworkApplications.map(mapLastModified),
                reportCards: dashboard.reportCards.map(mapEntries),
                schedules: dashboard.schedules.map(mapEntries)
            }))
        )

    getEmployeeDashboard = (ownEntriesOnly: boolean): Observable<EmployeeDashboard> =>
        this.http
            .get<EmployeeDashboardJSON>('dashboard', new HttpParams().set('ownEntriesOnly', ownEntriesOnly))
            .pipe(map(dashboard => ({...dashboard, schedules: dashboard.schedules.map(mapEntries)})))
}
