import {TimetableEntryAtom} from '../../models/timetable'
import {User} from '../../models/user.model'

export function calculateWorkload(entries: readonly TimetableEntryAtom[]) {
    const totals: Record<string, {user: User, minutes: number}> = Object.create(null)
    for (const {start, end, supervisor} of entries) {
        const minutes = (end.hour - start.hour) * 60 + end.minute - start.minute
        for (const user of supervisor) {
            const total = totals[user.id] ??= {user, minutes: 0}
            total.minutes += minutes
        }
    }
    return Object.values(totals).map(({user, minutes}) => ({user, workload: minutes / 60}))
}
