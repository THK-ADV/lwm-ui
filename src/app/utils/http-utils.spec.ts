import {mapReportCardRescheduledAtomJSON, mapTimeRange} from './http-utils'
import {Time} from '../models/time.model'

const range = {date: '2026-03-30', start: '08:15', end: '10:00:30'}

it('maps both times on the supplied day and preserves the other fields', () => {
    const source = Object.freeze({...range, id: 'entry', members: 0})
    const entry = mapTimeRange(source)
    expect(entry).toMatchObject({id: 'entry', members: 0, date: new Date(2026, 2, 30)})
    expect(entry.start).toBeInstanceOf(Time)
    expect(entry.start.at(entry.date)).toEqual(new Date(2026, 2, 30, 8, 15))
    expect(entry.end.at(entry.date)).toEqual(new Date(2026, 2, 30, 10, 0, 30))
})

it('preserves the modification instant independently of the rescheduled slot', () => {
    const room = {id: 'room', label: 'Raum', description: '', capacity: 30}
    const result = mapReportCardRescheduledAtomJSON({
        ...range, room, id: 'move', lastModified: '2026-03-28T22:30:00+01:00'
    })
    expect(result.room).toBe(room)
    expect(result.lastModified.toISOString()).toBe('2026-03-28T21:30:00.000Z')
    expect(result.start.hour).toBe(8)
})
