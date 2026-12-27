import {Room} from './room.model'
import {TimeRange, TimeRangeJSON} from './time.model'

export type RescheduleReason = 'Krankheit' | 'Terminkollision' | 'Privat' | 'Sonstiges' | 'Erneuter Versuch' | 'Defizit'

export type ReportCardRescheduledAtom = Omit<ReportCardRescheduledAtomJSON, keyof TimeRangeJSON | 'lastModified'> &
    TimeRange & {lastModified: Date}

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
