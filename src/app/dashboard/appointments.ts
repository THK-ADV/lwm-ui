import {CourseRef} from '../models/course.model'
import {DashboardReportCard, DashboardSchedule} from '../models/dashboard.model'
import {calendarRange, compareByEnd, TimeRange} from '../models/time.model'

/** An appointment of the semester, either to supervise or to take part in. */
export interface SemesterAppointment extends TimeRange {
    course: CourseRef
    labwork: string
    topic?: string
    group: string | null
    room: string
    /** Relative to the dashboard */
    path: string
}

export const reportCardPath = (card: {id: string}, studentId?: string) =>
    `reportCards/labworks/${card.id}/students/${studentId}`

export const appointmentPath = (schedule: {course: CourseRef}, entry: {id: string}) =>
    `courses/${schedule.course.id}/scheduleEntries/${entry.id}`

export function semesterAppointments(
    schedules: readonly DashboardSchedule[],
    reportCards: readonly DashboardReportCard[] = [],
    studentId?: string
): SemesterAppointment[] {
    const supervised = schedules.flatMap(schedule =>
        schedule.entries.map(({date, start, end, room, group, id}) => ({
            date,
            start,
            end,
            room,
            group,
            course: schedule.course,
            labwork: schedule.label,
            path: appointmentPath(schedule, {id})
        }))
    )
    const own = reportCards.flatMap(card =>
        card.entries.map(({date, start, end, room, label, assignmentIndex}) => ({
            date,
            start,
            end,
            room,
            group: card.group,
            course: card.course,
            labwork: card.label,
            topic: `${assignmentIndex + 1}. ${label}`,
            path: reportCardPath(card, studentId)
        }))
    )
    return [...supervised, ...own].sort(compareByEnd)
}

/** The appointments of the next day that still has some ahead. */
export function nextAppointments(sorted: readonly SemesterAppointment[], now: Date): SemesterAppointment[] {
    const ahead = sorted.filter(appointment => calendarRange(appointment).end > now)
    return ahead.filter(({date}) => date.getTime() === ahead[0].date.getTime())
}
