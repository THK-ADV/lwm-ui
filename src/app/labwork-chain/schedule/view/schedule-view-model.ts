import {LabworkScheduleEntry} from '../../../services/schedule-entry.service'
import {calendarRange} from '../../../models/time.model'
import {Blacklist} from '../../../models/blacklist.model'
import {color, whiteColor} from '../../../utils/colors'
import {User} from '../../../models/user.model'
import {shortUserName} from '../../timetable/timetable-view-model'
import {Room} from '../../../models/room.model'

export type CalendarView = 'month' | 'list'

export interface ScheduleEntryProps {
    supervisorLabel: string
    roomLabel: string
    group: {label: string}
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

export const scheduleEntryProps = (supervisors: User[], room: Pick<Room, 'label'>, group: {label: string}) => ({
    supervisorLabel: supervisorLabel(supervisors),
    roomLabel: room.label,
    group: group
})

export const makeScheduleEntryEvents = (
    labwork: string,
    entries: Readonly<LabworkScheduleEntry[]>
): ScheduleEntryEvent<ScheduleEntryProps>[] => {
    const go = (e: LabworkScheduleEntry): ScheduleEntryEvent<ScheduleEntryProps> => {
        const backgroundColor = color('primary')
        const foregroundColor = whiteColor()
        const props = scheduleEntryProps(e.supervisor, e.room, e.group)

        return {
            allDay: false,
            ...calendarRange(e),
            title: `${labwork} in ${e.room.label} (Grp. ${e.group.label})`,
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


