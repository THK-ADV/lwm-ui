import {SchedulePlan} from '../../../services/schedule-entry.service'
import {makeScheduleEntryEvents, previewEntries} from './schedule-preview-view-model'

it('shows each appointment of a plan with the label and size of its group', () => {
    const slot = {date: '2026-03-30', start: '09:00:00', end: '10:30:00', supervisor: ['s1', 's2']}
    const plan: SchedulePlan = {
        labwork: 'lab',
        groups: [
            {id: 'a', label: 'A', members: ['1', '2']},
            {id: 'b', label: 'B', members: []}
        ],
        entries: [
            {...slot, room: 'r1', group: 'b'},
            {...slot, room: 'r2', group: 'a'}
        ]
    }

    const entries = previewEntries(plan)

    expect(entries.map(entry => entry.group)).toEqual([
        {id: 'b', label: 'B', size: 0},
        {id: 'a', label: 'A', size: 2}
    ])
    const [event] = makeScheduleEntryEvents(entries)
    expect(event.start).toEqual(new Date(2026, 2, 30, 9))
    expect(event.end).toEqual(new Date(2026, 2, 30, 10, 30))
    expect(event.title).toBe('- Grp. B - Raum 1')
    expect(event.extendedProps?.supervisorLabel).toBe('2 Betreuer')
})
