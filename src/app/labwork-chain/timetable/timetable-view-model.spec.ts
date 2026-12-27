import {Time} from '../../models/time.model'
import {TimetableAtom} from '../../models/timetable'
import {calculateWorkload, makeCalendarEvents} from './timetable-view-model'

describe('Timetable entry changes', () => {
    const room = {id: 'room', label: 'A', capacity: 20, description: ''}

    function makeTimetable(): TimetableAtom {
        return {
            id: 'timetable',
            start: new Date(2026, 1, 2),
            localBlacklist: [],
            labwork: {id: 'lab', course: 'course'},
            entries: [
                {
                    room,
                    supervisor: [],
                    dayIndex: 1,
                    start: Time.fromTimeString('09:00:00'),
                    end: Time.fromTimeString('10:00:00')
                }
            ]
        }
    }

    it('adds minutes by supervisor ID', () => {
        const [slot] = makeTimetable().entries
        const first = {firstname: 'A', lastname: 'Z', id: 'a', email: '', campusId: 'az'}
        const second = {...first, id: 'b'}
        const totals = calculateWorkload([
            slot,
            {...slot, supervisor: [first, second], start: Time.fromTimeString('09:15')},
            {...slot, supervisor: [first]}
        ])
        expect(totals).toEqual([
            {user: first, workload: 1.75},
            {user: second, workload: 0.75}
        ])
    })

    it('sorts the supervisors of an event without changing the timetable or the indices used for edits', () => {
        const timetable = makeTimetable()
        const user = {firstname: 'A', lastname: 'Z', id: '1', email: '', campusId: 'az'}
        timetable.entries[0].supervisor = [user, {...user, id: '2', lastname: 'A'}]
        timetable.entries.unshift({...timetable.entries[0], room: {...room, label: 'B'}})

        const events = makeCalendarEvents(timetable)
        expect(events.map(e => e.title)).toEqual(['B\n\nA. A\nA. Z', 'A\n\nA. A\nA. Z'])
        expect(events.map(e => e.id)).toEqual(['0', '1'])
        expect(timetable.entries.map(e => e.room.label)).toEqual(['B', 'A'])
        expect(timetable.entries[1].supervisor[0]).toBe(user)
    })
})
