import {Time, TimeRange, TimeRangeJSON} from '../models/time.model'
import {Semester, SemesterJSON} from '../models/semester.model'
import {TimetableAtom, TimetableAtomJSON} from '../models/timetable'
import {LabworkAtom, LabworkAtomJSON} from '../models/labwork.model'
import {ReportCardRescheduledAtom, ReportCardRescheduledAtomJSON} from '../models/report-card-rescheduled.model'

// Date-only ISO strings describe a local calendar day. Date.parse would interpret them as UTC.
export const calendarDay = (value: string) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value)

export function mapTimeRange<T extends TimeRangeJSON>(entry: T): Omit<T, keyof TimeRangeJSON> & TimeRange {
    return {
        ...entry,
        date: calendarDay(entry.date),
        start: Time.fromTimeString(entry.start),
        end: Time.fromTimeString(entry.end)
    }
}

export function mapLastModified<T extends {lastModified: string}>(
    entry: T
): Omit<T, 'lastModified'> & {lastModified: Date} {
    return {...entry, lastModified: new Date(entry.lastModified)}
}

export const mapReportCardRescheduledAtomJSON = (entry: ReportCardRescheduledAtomJSON): ReportCardRescheduledAtom =>
    mapLastModified(mapTimeRange(entry))

export const mapSemesterJSON = (semester: SemesterJSON): Semester => ({
    ...semester,
    start: calendarDay(semester.start),
    end: calendarDay(semester.end),
    examStart: calendarDay(semester.examStart)
})

export const mapLabworkJSON = (labwork: LabworkAtomJSON): LabworkAtom => ({
    ...labwork,
    semester: mapSemesterJSON(labwork.semester)
})

export const mapTimetableAtomJSON = (timetable: TimetableAtomJSON): TimetableAtom => ({
    ...timetable,
    start: calendarDay(timetable.start),
    entries: timetable.entries.map(entry => ({
        ...entry,
        start: Time.fromTimeString(entry.start),
        end: Time.fromTimeString(entry.end)
    })),
    localBlacklist: timetable.localBlacklist.map(mapTimeRange)
})
