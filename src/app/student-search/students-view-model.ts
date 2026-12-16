import {Observable} from 'rxjs'
import {CourseRef} from '../models/course.model'
import {ReportCardEntryType} from '../models/report-card-entry.model'
import {ReportCardRescheduledAtomJSON} from '../models/report-card-rescheduled.model'
import {TimeRangeJSON} from '../models/time.model'
import {User} from '../models/user.model'
import {HttpService} from '../services/http.service'

/** The report cards of a student that the current user may see. Courses and labworks are sorted for display. */
export interface StudentSearchDashboard {
    user: SearchedStudent
    /** Id of the current semester. */
    semester: string
    courses: CourseContent[]
}

export interface SearchedStudent extends User {
    email: string
    enrollment: string | null
}

export interface CourseContent extends CourseRef {
    labworks: LabworkContent[]
}

export interface LabworkContent {
    label: string
    semester: {id: string; abbreviation: string}
    reportCardEntries: ReportCardEntryContent[]
}

export interface ReportCardEntryContent extends TimeRangeJSON {
    id: string
    label: string
    assignmentIndex: number
    room: {id: string; label: string}
    entryTypes: ReportCardEntryType[]
    annotations: number
    reschedules: (Omit<ReportCardRescheduledAtomJSON, 'room'> & {room: {id: string; label: string}})[]
}

export const fetchStudentSearchDashboard = (http: HttpService, studentId: string): Observable<StudentSearchDashboard> =>
    http.getById('studentSearch', studentId)
