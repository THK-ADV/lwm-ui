import {TimeRange, TimeRangeJSON} from './time.model'
import {Room} from './room.model'
import {User} from './user.model'
import {EntryType} from './assignment-plan.model'

export interface ReportCardEntryType {
    entryType: EntryType
    bool?: boolean | null
    int: number
    id: string
}

/** What it takes to show and change the results of an entry. */
export interface GradableEntry {
    labwork: {course: string}
    entryTypes: ReportCardEntryType[]
}

export interface ReportCardEntryJSON extends TimeRangeJSON, GradableEntry {
    id: string
    label: string
    assignmentIndex: number
    room: Pick<Room, 'id' | 'label'>
}

export type ReportCardEntry = Omit<ReportCardEntryJSON, keyof TimeRangeJSON> & TimeRange

/** Staff reschedule and annotate entries, so they know whose entry it is. */
export type ManagedReportCardEntry = ReportCardEntry & {
    student: User
    labwork: {semester: string}
}
