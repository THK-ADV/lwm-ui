import {ReportCardRescheduledAtom} from './report-card-rescheduled.model'

export function latestReportCardReschedule(reschedules?: ReportCardRescheduledAtom[]) {
    if (!reschedules?.length) return undefined
    return reschedules.reduce((a, b) => a.lastModified > b.lastModified ? a : b)
}
