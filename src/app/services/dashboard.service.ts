import {Injectable, inject} from '@angular/core'
import {DashboardEvaluationResult, DashboardGroupLabel, EmployeeDashboard, StudentDashboard} from '../models/dashboard.model'
import {Observable} from 'rxjs'
import {atomicParams, HttpService} from './http.service'
import {SemesterJSON} from '../models/semester.model'
import {Employee, StudentAtom} from '../models/user.model'
import {CourseAtom} from '../models/course.model'
import {ScheduleEntryAtomJSON} from '../models/schedule-entry.model'
import {mapLabworkJSON, mapReportCardRescheduledAtomJSON, mapSemesterJSON, mapTimeRange} from '../utils/http-utils'
import {map} from 'rxjs/operators'
import {LabworkAtomJSON} from '../models/labwork.model'
import {LabworkApplicationAtom} from '../models/labwork.application.model'
import {ReportCardEntryAtomJSON} from '../models/report-card-entry.model'
import {ReportCardRescheduledAtomJSON} from '../models/report-card-rescheduled.model'

interface DashboardJSON {
    status: 'student' | 'employee'
    semester: SemesterJSON
}

interface EmployeeDashboardJSON extends DashboardJSON {
    user: Employee
    courses: CourseAtom[]
    scheduleEntries: ScheduleEntryAtomJSON[]
}

interface StudentDashboardJSON extends DashboardJSON {
    user: StudentAtom
    labworks: LabworkAtomJSON[]
    labworkApplications: LabworkApplicationAtom[]
    groups: DashboardGroupLabel[]
    reportCardEntries: [ReportCardEntryAtomJSON, ReportCardRescheduledAtomJSON[]][]
    evaluationResults: DashboardEvaluationResult[]
    scheduleEntries: ScheduleEntryAtomJSON[]
}

@Injectable({
    providedIn: 'root'
})
export class DashboardService {
    private readonly http = inject(HttpService)

    getStudentDashboard = (): Observable<StudentDashboard> =>
        this.http.get<StudentDashboardJSON>('dashboard', atomicParams.set('entriesSinceNow', false))
            .pipe(map(this.studentDashboardFromJSON))

    getEmployeeDashboard = (ownEntriesOnly: boolean): Observable<EmployeeDashboard> =>
        this.http.get<EmployeeDashboardJSON>('dashboard',
            atomicParams.set('ownEntriesOnly', ownEntriesOnly).set('entriesSinceNow', false))
            .pipe(map(this.employeeDashboardFromJSON))

    private employeeDashboardFromJSON = (x: EmployeeDashboardJSON): EmployeeDashboard => ({
        ...x,
        semester: mapSemesterJSON(x.semester),
        scheduleEntries: x.scheduleEntries.map(mapTimeRange)
    })

    private studentDashboardFromJSON = (x: StudentDashboardJSON): StudentDashboard => ({
        ...x,
        semester: mapSemesterJSON(x.semester),
        labworks: x.labworks.map(mapLabworkJSON),
        reportCardEntries: x.reportCardEntries.map(([e, rs]) =>
            [mapTimeRange(e), rs.map(mapReportCardRescheduledAtomJSON)]
        ),
        scheduleEntries: x.scheduleEntries.map(mapTimeRange)
    })
}
