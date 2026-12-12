import {TimetableAtom, TimetableEntryAtom, TimetableEntryProtocol, TimetableProtocol} from '../../models/timetable'
import {Time} from '../../models/time.model'
import {User} from '../../models/user.model'
import {between} from '../../utils/functions'
import {Room} from '../../models/room.model'
import {Observable} from 'rxjs'
import {TimetableService} from '../../services/timetable.service'
import {format, formatTime} from '../../utils/lwmdate-adapter'

export interface CalendarEvent {
    title: string
    start: Date
    end: Date
    id: string
    extendedProps: {
      dayIndex: number
      room: Room
      supervisor: User[]
    }
  }

export const makeCalendarEvents = (t: TimetableAtom): CalendarEvent[] => {
    const now = new Date()
    return t.entries
        // Edits use the original entry index, independent of the calendar's display order.
        .map((e, i) => makeCalendarEvent(now, e, i))
        .sort((a, b) => a.extendedProps.room.label.localeCompare(b.extendedProps.room.label))
}

const makeCalendarEvent = (
    now: Date,
    e: Readonly<TimetableEntryAtom>,
    i: number,
  ): CalendarEvent => {
    shiftToWeekday(now, e.dayIndex)
  
    return {
      title: `${e.room.label}\n\n${supervisorLabel(e.supervisor)}`,
      start: Time.withNewDate(now, e.start).date,
      end: Time.withNewDate(now, e.end).date,
      extendedProps: {
        dayIndex: e.dayIndex,
        room: e.room,
        supervisor: e.supervisor,
      },
      id: i.toString(),
    }
  }

const supervisorLabel = (supervisors: User[]): string => {
    return [...supervisors]
        .sort((lhs, rhs) => lhs.lastname.localeCompare(rhs.lastname))
        .map(shortUserName)
        .join('\n')
}

const shiftToWeekday = (date: Readonly<Date>, wd: Readonly<number>) => {
    if (!between(wd, 1, 5)) {
        return
    }

    const currentDay = dayIndex(date)
    const distance = wd - currentDay
    date.setDate(date.getDate() + distance)
}

export const shortUserName = (u: User): string => {
    return `${u.firstname.charAt(0)}. ${u.lastname}`
}

export const updateTimetableEntry$ = (
    service: TimetableService,
    existing: Readonly<TimetableAtom>,
    id: number,
    update: (e: Readonly<TimetableEntryAtom>) => Readonly<TimetableEntryAtom>
): Observable<TimetableAtom> => {
    const copy = {...existing, entries: [...existing.entries]}
    copy.entries[id] = update(copy.entries[id])
    return service.update(copy.labwork.course, copy.id, toTimetableProtocol(copy))
}

export const removeTimetableEntry$ = (
    service: TimetableService,
    existing: Readonly<TimetableAtom>,
    id: number
): Observable<TimetableAtom> => {
    const copy = {...existing, entries: [...existing.entries]}
    copy.entries.splice(id, 1)
    return service.update(copy.labwork.course, copy.id, toTimetableProtocol(copy))
}

export const createTimetableEntry$ = (
    service: TimetableService,
    existing: Readonly<TimetableAtom>,
    supervisor: Readonly<User[]>,
    room: Readonly<Room>,
    start: Date,
    end: Date
): Observable<TimetableAtom> => {
    const copy = {...existing, entries: [...existing.entries]}
    copy.entries.push({
        dayIndex: dayIndex(start),
        room: room,
        supervisor: [...supervisor],
        start: Time.fromDate(start),
        end: Time.fromDate(end)
    })

    return service.update(copy.labwork.course, copy.id, toTimetableProtocol(copy))
}

export const updateTimetable$ = (
    service: TimetableService,
    existing: Readonly<TimetableAtom>,
    update: (t: Readonly<TimetableAtom>) => Readonly<TimetableAtom>
): Observable<TimetableAtom> => {
    return service.update(existing.labwork.course, existing.id, toTimetableProtocol(update(existing)))
}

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

export const updateTime = (start: Date, end: Date): (entry: Readonly<TimetableEntryAtom>) => Readonly<TimetableEntryAtom> => {
    return entry => {
        return {...entry, start: Time.fromDate(start), end: Time.fromDate(end), dayIndex: dayIndex(start)}
    }
}

export const updateSupervisorAndRoom = (
    room: Room, supervisors: User[]
): (entry: Readonly<TimetableEntryAtom>) => Readonly<TimetableEntryAtom> => {
    return entry => ({...entry, supervisor: supervisors, room: room})
}

export const updateStartDate = (date: Date): (t: Readonly<TimetableAtom>) => Readonly<TimetableAtom> => {
    return t => ({...t, start: date})
}

export const isValidTimetableEntry = (start: Date, end: Date): boolean => {
    return dayIndex(start) === dayIndex(end)
}

const dayIndex = (date: Readonly<Date>): number => {
    return date.getDay()
}
