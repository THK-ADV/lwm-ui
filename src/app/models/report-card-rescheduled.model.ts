import {Room} from './room.model'
import {TimeRange, TimeRangeJSON} from './time.model'

export type RescheduleReason = 'Krankheit' | 'Terminkollision' | 'Privat' | 'Sonstiges' | 'Erneuter Versuch' | 'Defizit'

export interface ReportCardRescheduledAtom extends TimeRange {
    room: Pick<Room, 'id' | 'label'>
    reason?: RescheduleReason
    lastModified: Date
    id: string
}

export interface ReportCardRescheduledAtomJSON extends TimeRangeJSON {
    room: Pick<Room, 'id' | 'label'>
    reason?: RescheduleReason
    lastModified: string
    id: string
}

export interface ReportCardRescheduledProtocol extends TimeRangeJSON {
    reportCardEntry: string
    room: string
    reason?: RescheduleReason
}
