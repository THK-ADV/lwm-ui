import {TestBed} from '@angular/core/testing'
import {firstValueFrom, of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {Time} from '../../models/time.model'
import {TimetableAtom} from '../../models/timetable'
import {TimetableService} from '../../services/timetable.service'
import {
    createTimetableEntry$, removeTimetableEntry$, updateStartDate,
    updateTime, updateTimetable$, updateTimetableEntry$
} from './timetable-view-model'

describe('Timetable entry changes', () => {
    const room = {id: 'room', label: 'A', capacity: 20, description: ''}
    const start = new Date(2026, 1, 2, 11)
    const end = new Date(2026, 1, 2, 12)

    it.each(['create', 'edit', 'delete'] as const)('does not resend a failed %s when changing the start date', async action => {
        const timetable: TimetableAtom = {
            id: 'timetable', start: new Date(2026, 1, 2), localBlacklist: [],
            labwork: {
                id: 'lab', course: 'course', label: 'Lab', description: '', semester: 'semester',
                degree: 'degree', subscribable: false, published: false
            },
            entries: [{
                room, supervisor: [], dayIndex: 1,
                start: Time.fromTimeString('09:00:00'), end: Time.fromTimeString('10:00:00')
            }]
        }
        const update = vi.fn<TimetableService['update']>()
            .mockReturnValueOnce(throwError(() => new Error('timeout')))
            .mockReturnValueOnce(of(timetable))
        TestBed.configureTestingModule({providers: [{provide: TimetableService, useValue: {update}}]})
        const service = TestBed.inject(TimetableService)
        const changes = {
            create: () => createTimetableEntry$(service, timetable, [], room, start, end),
            edit: () => updateTimetableEntry$(service, timetable, 0, updateTime(start, end)),
            delete: () => removeTimetableEntry$(service, timetable, 0)
        }

        await expect(firstValueFrom(changes[action]())).rejects.toThrow('timeout')
        const requestedTimes = update.mock.calls[0][2].entries.map(e => e.start)
        expect(requestedTimes).toEqual({create: ['09:00:00', '11:00:00'], edit: ['11:00:00'], delete: []}[action])

        await firstValueFrom(updateTimetable$(service, timetable, updateStartDate(new Date(2026, 1, 9))))
        expect(update.mock.calls[1][2].entries).toEqual([
            {room: room.id, supervisor: [], dayIndex: 1, start: '09:00:00', end: '10:00:00'}
        ])
    })
})
