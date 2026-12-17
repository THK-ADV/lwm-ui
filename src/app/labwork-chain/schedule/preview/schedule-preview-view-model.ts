import {GroupSummary, SchedulePlan} from '../../../services/schedule-entry.service'
import {scheduleEntryEventTitleShort, ScheduleEntryEvent, ScheduleEntryProps} from '../view/schedule-view-model'
import {color, whiteColor} from '../../../utils/colors'
import {calendarRange, TimeRange} from '../../../models/time.model'
import {mapTimeRange} from '../../../utils/http-utils'

export interface PreviewEntry extends TimeRange {
    room: string
    supervisor: string[]
    group: GroupSummary
}

export const previewEntries = (plan: Readonly<SchedulePlan>): PreviewEntry[] => {
    const groups = new Map(plan.groups.map(({id, label, members}) => [id, {id, label, size: members.length}]))
    return plan.entries.map(entry => ({...mapTimeRange(entry), group: groups.get(entry.group)!}))
}

export const makeScheduleEntryEvents = (
    entries: Readonly<PreviewEntry[]>
): ScheduleEntryEvent<ScheduleEntryProps>[] => {
    // Retain the existing numbering for both numeric and UUID room IDs.
    const roomNumbers: Record<string, number> = Object.create(null)
    for (const entry of entries) roomNumbers[entry.room] = 0
    Object.keys(roomNumbers).forEach((room, i) => (roomNumbers[room] = i + 1))

    const backgroundColor = color('primary')
    return entries.map(e => {
        const props = {
            supervisorLabel: `${e.supervisor.length} Betreuer`,
            roomLabel: `Raum ${roomNumbers[e.room]}`,
            group: e.group
        }
        return {
            allDay: false,
            ...calendarRange(e),
            title: scheduleEntryEventTitleShort('month', props),
            borderColor: backgroundColor,
            backgroundColor,
            textColor: whiteColor(),
            extendedProps: props
        }
    })
}
