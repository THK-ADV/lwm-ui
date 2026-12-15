import {ReportCardEntryAtom} from '../models/report-card-entry.model'
import {latestReportCardReschedule} from '../models/report-card-entry-reschedules.model'
import {ReportCardRescheduledAtom} from '../models/report-card-rescheduled.model'
import {ScheduleEntryAtom} from '../models/schedule-entry.model'
import {shortUserName} from '../labwork-chain/timetable/timetable-view-model'
import {distinctEntryTypeColumns} from '../report-card-table/report-card-table-utils'
import {fullUserName} from '../utils/component.utils'
import {format, formatTime} from '../utils/lwmdate-adapter'
import {compareUsers} from '../utils/sort'

function matchesSlot(entry: ScheduleEntryAtom, move: ReportCardRescheduledAtom): boolean {
    return move.date.getTime() === entry.date.getTime() && move.start.equals(entry.start) &&
        move.end.equals(entry.end) && move.room.id === entry.room.id
}

export function scheduleView(schedule: ScheduleEntryAtom, cards: [ReportCardEntryAtom, number, ReportCardRescheduledAtom[]][]) {
    let added = 0
    let removed = 0
    const rows = cards.map(([entry, annotations, moves]) => {
        const latest = latestReportCardReschedule(moves)
        const moved = latest && (matchesSlot(schedule, latest) ? 'in' : 'out')
        if (moved === 'in') added++
        if (moved === 'out') removed++
        return {entry, annotations, moved, name: fullUserName(entry.student)}
    }).sort((a, b) => compareUsers(a.entry.student, b.entry.student))

    const changes = []
    if (added) changes.push(`${added} hinzugefügt`)
    if (removed) changes.push(`${removed} entfernt`)
    const participants = `${rows.length - removed} Teilnehmer` + (changes.length ? ` (${changes.join(' und ')})` : '')
    const first = cards[0]?.[0]
    const columns = [
        {attr: 'index', title: '#'},
        {attr: 'systemId', title: 'GMID'},
        {attr: 'name', title: 'Name'},
        ...distinctEntryTypeColumns(rows.flatMap(row => row.entry.entryTypes))
    ]
    return {
        title: `${schedule.labwork.label} - Gruppe ${schedule.group.label}`,
        details: [
            ['Termin', first ? `${first.assignmentIndex + 1} - ${first.label}` : ''],
            ['Raum', schedule.room.label],
            ['Datum', format(schedule.date, 'dd.MM.yyyy')],
            ['Zeitraum', `${formatTime(schedule.start, 'HH:mm')} Uhr - ${formatTime(schedule.end, 'HH:mm')} Uhr`],
            ['Betreuer', schedule.supervisor.map(shortUserName).join(', ')],
            ['Teilnehmer', participants]
        ],
        rows, columns, displayedColumns: columns.map(column => column.attr)
    }
}
