import {Time, TimeRange, TimeRangeJSON} from '../models/time.model'
import {Semester, SemesterJSON} from '../models/semester.model'
import {TimetableAtom, TimetableAtomJSON} from '../models/timetable'
import {LabworkAtom, LabworkAtomJSON} from '../models/labwork.model'
import {ReportCardRescheduledAtom, ReportCardRescheduledAtomJSON} from '../models/report-card-rescheduled.model'

export function mapTimeRange<T extends TimeRangeJSON>(entry: T): Omit<T, keyof TimeRangeJSON> & TimeRange {
    const date = new Date(entry.date)
    return {
        ...entry,
        date,
        start: Time.fromTimeString(entry.start, date),
        end: Time.fromTimeString(entry.end, date)
    }
}

export function mapLastModified<T extends {lastModified: string}>(entry: T): Omit<T, 'lastModified'> & {lastModified: Date} {
    return {...entry, lastModified: new Date(entry.lastModified)}
}

export const mapReportCardRescheduledAtomJSON = (entry: ReportCardRescheduledAtomJSON): ReportCardRescheduledAtom =>
    mapLastModified(mapTimeRange(entry))

export const mapSemesterJSON = (semester: SemesterJSON): Semester => ({
    ...semester,
    start: new Date(semester.start),
    end: new Date(semester.end),
    examStart: new Date(semester.examStart)
})

export const mapLabworkJSON = (labwork: LabworkAtomJSON): LabworkAtom => ({
    ...labwork,
    semester: mapSemesterJSON(labwork.semester)
})

export const mapTimetableAtomJSON = (timetable: TimetableAtomJSON): TimetableAtom => {
    const start = new Date(timetable.start)
    return {
        ...timetable,
        start,
        entries: timetable.entries.map(entry => ({
            ...entry,
            start: Time.fromTimeString(entry.start, start),
            end: Time.fromTimeString(entry.end, start)
        })),
        localBlacklist: timetable.localBlacklist.map(mapTimeRange)
    }
}
