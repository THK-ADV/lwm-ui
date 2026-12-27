import {TimetableAtom, TimetableEntryAtom, TimetableEntryProtocol, TimetableProtocol} from '../../models/timetable'
import {Time} from '../../models/time.model'
import {User} from '../../models/user.model'
import {Observable} from 'rxjs'
import {TimetableService} from '../../services/timetable.service'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {compareUsers} from '../../utils/sort'

export const makeCalendarEvents = (t: TimetableAtom) => {
    const now = new Date()
    return t.entries.map((e, i) => makeCalendarEvent(now, e, i))
}

const makeCalendarEvent = (now: Date, e: Readonly<TimetableEntryAtom>, i: number) => {
    const day = new Date(now)
    if (e.dayIndex >= 1 && e.dayIndex <= 5) day.setDate(now.getDate() + e.dayIndex - now.getDay())

    return {
        title: `${e.room.label}\n\n${supervisorLabel(e.supervisor, '\n')}`,
        start: e.start.at(day),
        end: e.end.at(day),
        id: i.toString()
    }
}

export const supervisorLabel = (supervisors: User[], separator = ', '): string =>
    [...supervisors].sort(compareUsers).map(shortUserName).join(separator)

export const shortUserName = (u: User): string => {
    return `${u.firstname.charAt(0)}. ${u.lastname}`
}

export function calculateWorkload(entries: readonly TimetableEntryAtom[]) {
    const totals = new Map<string, {user: User; minutes: number}>()
    for (const {start, end, supervisor} of entries) {
        const minutes = (end.hour - start.hour) * 60 + end.minute - start.minute
        for (const user of supervisor) {
            totals.set(user.id, {user, minutes: minutes + (totals.get(user.id)?.minutes ?? 0)})
        }
    }
    return Array.from(totals.values(), ({user, minutes}) => ({user, workload: minutes / 60}))
}

export const updateTimetable$ = (
    service: TimetableService,
    timetable: Readonly<TimetableAtom>,
    changes: Partial<Pick<TimetableAtom, 'start' | 'entries'>>
): Observable<TimetableAtom> =>
    service.update(timetable.labwork.course, timetable.id, toTimetableProtocol({...timetable, ...changes}))

export const updateTimetableEntry$ = (
    service: TimetableService,
    timetable: Readonly<TimetableAtom>,
    index: number,
    changes: Partial<TimetableEntryAtom>
): Observable<TimetableAtom> =>
    updateTimetable$(service, timetable, {
        entries: timetable.entries.map((entry, i) => (i === index ? {...entry, ...changes} : entry))
    })

export const slotTimes = (start: Date, end: Date) => ({
    dayIndex: start.getDay(),
    start: Time.fromDate(start),
    end: Time.fromDate(end)
})

const toTimetableProtocol = (t: TimetableAtom): TimetableProtocol => {
    return {
        labwork: t.labwork.id,
        start: format(t.start, 'yyyy-MM-dd'),
        localBlacklist: t.localBlacklist.map(x => x.id),
        entries: t.entries.map(toTimetableEntry)
    }
}

const toTimetableEntry = (e: TimetableEntryAtom): TimetableEntryProtocol => {
    return {
        dayIndex: e.dayIndex,
        room: e.room.id,
        supervisor: e.supervisor.map(x => x.id),
        start: formatTime(e.start),
        end: formatTime(e.end)
    }
}

export const isValidTimetableEntry = (start: Date, end: Date): boolean => {
    return start.getDay() === end.getDay()
}
