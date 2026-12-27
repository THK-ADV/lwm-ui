import {LabworkScheduleEntry} from '../../../services/schedule-entry.service'
import {calendarRange} from '../../../models/time.model'
import {Blacklist} from '../../../models/blacklist.model'
import {colors} from '../../../utils/colors'
import {supervisorLabel} from '../../timetable/timetable-view-model'

export type CalendarView = 'month' | 'list'

export interface ScheduleEntryProps {
    supervisorLabel: string
    roomLabel: string
    group: {label: string}
}

export interface ScheduleEntryEvent {
    title: string
    start: Date
    end: Date
    allDay?: boolean
    color: string
    extendedProps?: ScheduleEntryProps
}

export const makeScheduleEntryEvents = (
    labwork: string,
    entries: Readonly<LabworkScheduleEntry[]>
): ScheduleEntryEvent[] =>
    entries.map(e => ({
        ...calendarRange(e),
        title: `${labwork} in ${e.room.label} (Grp. ${e.group.label})`,
        color: colors.primary,
        extendedProps: {supervisorLabel: supervisorLabel(e.supervisor), roomLabel: e.room.label, group: e.group}
    }))

export const scheduleEntryEventTitleShort = (view: CalendarView, props: ScheduleEntryProps) => {
    switch (view) {
        case 'month':
            return `- Grp. ${props.group.label} - ${props.roomLabel}`
        case 'list':
            return `Grp. ${props.group.label} - ${props.roomLabel}: ${props.supervisorLabel}`
    }
}

export const makeBlacklistEvents = (blacklists: Blacklist[]): ScheduleEntryEvent[] =>
    blacklists.map(b => ({
        allDay: true,
        ...calendarRange(b),
        title: b.label,
        color: colors.warn
    }))
