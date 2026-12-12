import {TimeRange, TimeRangeJSON} from './time.model'
import {Room} from './room.model'
import {User} from './user.model'
import {Labwork} from './labwork.model'
import {EntryType} from './assignment-plan.model'

export interface ReportCardEntryAtom extends TimeRange {
    student: User
    labwork: Labwork
    label: string
    room: Room
    entryTypes: ReportCardEntryType[]
    assignmentIndex: number
    id: string
}

export interface ReportCardEntryJSON extends TimeRangeJSON {
    student: string
    labwork: string
    label: string
    room: string
    entryTypes: ReportCardEntryType[]
    assignmentIndex: number
    id: string
}

export interface ReportCardEntryAtomJSON extends TimeRangeJSON {
    student: User
    labwork: Labwork
    label: string
    room: Room
    entryTypes: ReportCardEntryType[]
    assignmentIndex: number
    id: string
}

export interface ReportCardEntryType {
    entryType: EntryType
    bool?: boolean
    int: number
    id: string
}
