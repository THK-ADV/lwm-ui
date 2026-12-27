import {GroupSummary, SchedulePlan} from '../../../services/schedule-entry.service'
import {scheduleEntryEventTitleShort, ScheduleEntryEvent} from '../view/schedule-view-model'
import {colors} from '../../../utils/colors'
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

export const makeScheduleEntryEvents = (entries: Readonly<PreviewEntry[]>): ScheduleEntryEvent[] => {
    const rooms = [...new Set(entries.map(e => e.room))]
    return entries.map(e => {
        const props = {
            supervisorLabel: `${e.supervisor.length} Betreuer`,
            roomLabel: `Raum ${rooms.indexOf(e.room) + 1}`,
            group: e.group
        }
        return {
            ...calendarRange(e),
            title: scheduleEntryEventTitleShort('month', props),
            color: colors.primary,
            extendedProps: props
        }
    })
}
