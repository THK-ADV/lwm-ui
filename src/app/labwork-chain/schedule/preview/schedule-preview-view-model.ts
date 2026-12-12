import {ScheduleEntryGen, ScheduleEntryGenProtocol, ScheduleEntryService} from '../../../services/schedule-entry.service'
import {scheduleEntryEventTitleShort, ScheduleEntryEvent, ScheduleEntryProps} from '../view/schedule-view-model'
import {color, whiteColor} from '../../../utils/colors'
import {Time} from '../../../models/time.model'
import {isEmpty} from '../../../utils/functions'
import {EMPTY, Observable} from 'rxjs'
import {ScheduleEntryAtom} from '../../../models/schedule-entry.model'
import {format, formatTime} from '../../../utils/lwmdate-adapter'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'

export const makeScheduleEntryEvents = (entries: Readonly<ScheduleEntryGen[]>): ScheduleEntryEvent<ScheduleEntryProps>[] => {
    // Retain the existing numbering for both numeric and UUID room IDs.
    const roomNumbers: Record<string, number> = Object.create(null)
    for (const entry of entries) roomNumbers[entry.room] = 0
    Object.keys(roomNumbers).forEach((room, i) => roomNumbers[room] = i + 1)

    const backgroundColor = color('primary')
    return entries.map(e => {
        const props = {
            supervisorLabel: `${e.supervisor.length} Betreuer`,
            roomLabel: `Raum ${roomNumbers[e.room]}`,
            group: e.group
        }
        return {
            allDay: false,
            start: Time.withNewDate(e.date, e.start).date,
            end: Time.withNewDate(e.date, e.end).date,
            title: scheduleEntryEventTitleShort('month', props),
            borderColor: backgroundColor,
            backgroundColor,
            textColor: whiteColor(),
            extendedProps: props
        }
    })
}

export const createSchedule = (
    courseId: string,
    labworkId: string,
    entries: Readonly<ScheduleEntryGen[]>,
    service: ScheduleEntryService
): Observable<ScheduleEntryAtom[]> => {
    if (isEmpty(entries)) {
        return EMPTY
    } else {
        return service.create(
            courseId,
            {labwork: labworkId, entries: scheduleEntryGenProtocol(entries)}
        )
    }
}

export const deleteSchedule = (
    courseId: string,
    labworkId: string,
    service: ScheduleEntryService
): Observable<unknown> => service.delete(courseId, labworkId)

export const deleteReportCardEntries = (
    courseId: string,
    labworkId: string,
    service: ReportCardEntryService
): Observable<unknown> => service.delete(courseId, labworkId)

const scheduleEntryGenProtocol = (
    xs: Readonly<ScheduleEntryGen[]>
): ScheduleEntryGenProtocol[] => xs.map(x => ({
    ...x,
    date: format(x.date, 'yyyy-MM-dd'),
    start: formatTime(x.start),
    end: formatTime(x.end)
}))
