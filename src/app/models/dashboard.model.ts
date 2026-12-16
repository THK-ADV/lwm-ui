import {CourseRef} from './course.model'
import {LabworkAtom} from './labwork.model'
import {TimeRange} from './time.model'

/** The current semester. `start` and `end` are local calendar days (yyyy-MM-dd). */
export interface DashboardSemester {
    label: string
    start: string
    end: string
}

/** A labwork with its calendar entries, so that the labwork is not repeated with each of them. */
interface LabworkCalendar<Entry> {
    id: string
    label: string
    course: CourseRef
    entries: Entry[]
}

export type DashboardSchedule<Slot = TimeRange> = LabworkCalendar<
    Slot & {
        id: string
        room: string
        group: string
        supervisors: string | null
    }
>

/** The report card of a student. The slots already consider reschedules. */
export interface DashboardReportCard<Slot = TimeRange> extends LabworkCalendar<
    Slot & {
        label: string
        assignmentIndex: number
        room: string
    }
> {
    group: string | null
}

export type ApplicationLabwork = Pick<LabworkAtom, 'id' | 'label' | 'description' | 'subscribable' | 'published'> & {
    degree: {id: string}
}

/** The application of a student for one of the labworks above. */
export interface OwnApplication {
    id: string
    lastModified: Date
    labwork: {id: string}
    friends: {id: string}[]
}

export interface DashboardEvaluationResult {
    course: string
    semester: string
    passed: boolean
}

export interface EmployeeDashboard {
    semester: DashboardSemester
    schedules: DashboardSchedule[]
}

export interface StudentDashboard extends EmployeeDashboard {
    user: {id: string}
    labworks: ApplicationLabwork[]
    labworkApplications: (OwnApplication & {labwork: {course: string}})[]
    reportCards: DashboardReportCard[]
    evaluationResults: DashboardEvaluationResult[]
}
