import {Blacklist, BlacklistJSON} from './blacklist.model'
import {User} from './user.model'
import {Room} from './room.model'
import {Time} from './time.model'

export interface TimetableAtom {
    labwork: {id: string; course: string}
    entries: TimetableEntryAtom[]
    start: Date
    localBlacklist: Blacklist[]
    id: string
}

export type TimetableEntryAtom = Omit<TimetableEntryAtomJSON, 'start' | 'end'> & {start: Time; end: Time}

export interface TimetableProtocol {
    labwork: string
    entries: TimetableEntryProtocol[]
    start: string
    localBlacklist: string[]
}

export interface TimetableEntryProtocol {
    supervisor: string[]
    room: string
    dayIndex: number
    start: string
    end: string
}

export interface TimetableAtomJSON {
    labwork: {id: string; course: string}
    entries: TimetableEntryAtomJSON[]
    start: string
    localBlacklist: BlacklistJSON[]
    id: string
}

export interface TimetableEntryAtomJSON {
    supervisor: User[]
    room: Pick<Room, 'id' | 'label'>
    dayIndex: number
    start: string
    end: string
}
