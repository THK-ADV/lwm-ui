import {LabworkAtom} from './labwork.model'
import {TimeRange, TimeRangeJSON} from './time.model'
import {Room} from './room.model'
import {User} from './user.model'
import {Group} from './group.model'

export interface ScheduleEntryAtom extends TimeRange {
    labwork: LabworkAtom
    room: Room
    supervisor: User[]
    group: Group
    id: string
}

export interface ScheduleEntryAtomJSON extends TimeRangeJSON {
    labwork: LabworkAtom
    room: Room
    supervisor: User[]
    group: Group
    id: string
}

