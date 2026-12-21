import {shortUserName} from '../labwork-chain/timetable/timetable-view-model'
import {distinctEntryTypeColumns} from '../report-card-table/report-card-table-utils'
import {AppointmentParticipant} from '../services/report-card-entry.service'
import {Appointment} from '../services/schedule-entry.service'
import {fullUserName} from '../utils/component.utils'
import {count} from '../utils/functions'
import {format, formatTime} from '../utils/lwmdate-adapter'
import {compareUsers} from '../utils/sort'

export function scheduleView(schedule: Appointment, participants: AppointmentParticipant[]) {
    const rows = participants
        .map(participant => ({...participant, name: fullUserName(participant.entry.student)}))
        .sort((a, b) => compareUsers(a.entry.student, b.entry.student))
    const added = count(rows, row => row.moved === 'in')
    const removed = count(rows, row => row.moved === 'out')

    const changes = []
    if (added) changes.push(`${added} hinzugefügt`)
    if (removed) changes.push(`${removed} entfernt`)
    const attendance = `${rows.length - removed} Teilnehmer` + (changes.length ? ` (${changes.join(' und ')})` : '')
    const first = participants[0]?.entry
    const columns = [
        {attr: 'index', title: '#'},
        {attr: 'campusId', title: 'CampusID'},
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
            ['Teilnehmer', attendance]
        ],
        rows,
        columns,
        displayedColumns: columns.map(column => column.attr)
    }
}
