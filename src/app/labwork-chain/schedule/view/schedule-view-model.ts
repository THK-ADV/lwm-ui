import {ScheduleEntryAtom} from '../../../models/schedule-entry.model'
import {calendarRange} from '../../../models/time.model'
import {Blacklist} from '../../../models/blacklist.model'
import {color, whiteColor} from '../../../utils/colors'
import {User} from '../../../models/user.model'
import {Group} from '../../../models/group.model'
import {shortUserName} from '../../timetable/timetable-view-model'
import {Room} from '../../../models/room.model'

export type CalendarView = 'month' | 'list'

export interface ScheduleEntryProps {
    supervisorLabel: string
    roomLabel: string
    group: Group
}

export interface ScheduleEntryEvent<Props> {
    title: string
    start: Date
    end: Date
    allDay: boolean
    borderColor: string
    backgroundColor: string
    textColor: string
    extendedProps?: Props
}

export const scheduleEntryProps = (supervisors: User[], room: Room, group: Group) => ({
    supervisorLabel: supervisorLabel(supervisors),
    roomLabel: room.label,
    group: group
})

export const makeScheduleEntryEvents = (entries: Readonly<ScheduleEntryAtom[]>): ScheduleEntryEvent<ScheduleEntryProps>[] => {
    const go = (e: ScheduleEntryAtom): ScheduleEntryEvent<ScheduleEntryProps> => {
        const backgroundColor = color('primary')
        const foregroundColor = whiteColor()
        const props = scheduleEntryProps(e.supervisor, e.room, e.group)

        return {
            allDay: false,
            ...calendarRange(e),
            title: scheduleEntryEventTitleLong('month', e),
            borderColor: backgroundColor,
            backgroundColor: backgroundColor,
            textColor: foregroundColor,
            extendedProps: props
        }
    }

    return entries.map(go)
}

export const scheduleEntryEventTitleShort = (view: CalendarView, props: ScheduleEntryProps) => {
    switch (view) {
        case 'month':
            return `- Grp. ${props.group.label} - ${props.roomLabel}`
        case 'list':
            return `Grp. ${props.group.label} - ${props.roomLabel}: ${props.supervisorLabel}`
    }
}

export const scheduleEntryEventTitleLong = (view: CalendarView, e: ScheduleEntryAtom) => {
    switch (view) {
        case 'month':
            return `${e.labwork.label} in ${e.room.label} (Grp. ${e.group.label})`
        case 'list':
            return `${e.labwork.label} in ${e.room.label} (Grp. ${e.group.label}): ${supervisorLabel(e.supervisor)}`
    }
}

export const makeBlacklistEvents = (blacklists: Blacklist[]): ScheduleEntryEvent<never>[] => {
    const go = (b: Blacklist): ScheduleEntryEvent<never> => {
        const backgroundColor = color('warn')
        const foregroundColor = whiteColor()

        return {
            allDay: true,
            ...calendarRange(b),
            title: b.label,
            borderColor: backgroundColor,
            backgroundColor: backgroundColor,
            textColor: foregroundColor
        }
    }

    return blacklists.map(go)
}


const supervisorLabel = (supervisors: User[]): string => {
    return [...supervisors]
        .sort((lhs, rhs) => lhs.lastname.localeCompare(rhs.lastname))
        .map(shortUserName)
        .join(', ')
}


