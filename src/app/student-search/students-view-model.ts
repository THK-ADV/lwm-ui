import {CourseRef} from '../models/course.model'
import {ReportCardEntryJSON} from '../models/report-card-entry.model'
import {ReportCardRescheduledAtomJSON} from '../models/report-card-rescheduled.model'
import {UserOverview} from '../services/user.service'

/** The report cards of a student that the current user may see. Courses and labworks are sorted for display. */
export interface StudentSearchDashboard {
    user: UserOverview
    /** Id of the current semester. */
    semester: string
    courses: CourseContent[]
}

export interface CourseContent extends CourseRef {
    labworks: LabworkContent[]
}

export interface LabworkContent {
    label: string
    semester: {id: string; abbreviation: string}
    reportCardEntries: ReportCardEntryContent[]
}

export interface ReportCardEntryContent extends Omit<ReportCardEntryJSON, 'labwork'> {
    annotations: number
    reschedules: ReportCardRescheduledAtomJSON[]
}
