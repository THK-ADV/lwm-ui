import {TestBed} from '@angular/core/testing'
import {firstValueFrom, of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {calculateWorkload} from '../abstract-timetable-view/abstract-timetable-view-model'
import {Time} from '../../models/time.model'
import {TimetableAtom} from '../../models/timetable'
import {BlacklistService} from '../../services/blacklist.service'
import {addBlacklistToTimetable$} from '../timetable-blacklists/timetable-blacklists-view-model'
import {TimetableService} from '../../services/timetable.service'
import {
    createTimetableEntry$,
    makeCalendarEvents,
    removeTimetableEntry$,
    updateStartDate,
    updateTime,
    updateTimetable$,
    updateTimetableEntry$
} from './timetable-view-model'

describe('Timetable entry changes', () => {
    const room = {id: 'room', label: 'A', capacity: 20, description: ''}
    const start = new Date(2026, 1, 2, 11)
    const end = new Date(2026, 1, 2, 12)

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

    it('adds minutes by supervisor ID and keeps the first profile for each person', () => {
        const [slot] = makeTimetable().entries
        const first = {firstname: 'A', lastname: 'Z', id: 'a', email: '', campusId: 'az'}
        const second = {...first, id: 'b'}
        const totals = calculateWorkload([
            slot,
            {...slot, supervisor: [first, second], start: Time.fromTimeString('09:15')},
            {...slot, supervisor: [{...first, lastname: 'Other'}]}
        ])
        expect(totals).toEqual([
            {user: first, workload: 1.75},
            {user: second, workload: 0.75}
        ])
    })

    it('sorts the calendar without changing the timetable or the indices used for edits', () => {
        const timetable = makeTimetable()
        const user = {firstname: 'A', lastname: 'Z', id: '1', email: '', campusId: 'az'}
        timetable.entries[0].supervisor = [user, {...user, id: '2', lastname: 'A'}]
        timetable.entries.unshift({...timetable.entries[0], room: {...room, label: 'B'}})

        const events = makeCalendarEvents(timetable)
        expect(events.map(e => e.extendedProps.room.label)).toEqual(['A', 'B'])
        expect(events.map(e => e.id)).toEqual(['1', '0'])
        expect(timetable.entries.map(e => e.room.label)).toEqual(['B', 'A'])
        expect(timetable.entries[1].supervisor[0]).toBe(user)
    })

    it('keeps unsaved blacklists out of the timetable after an update failure', async () => {
        const timetable = makeTimetable()
        const update = vi.fn(() => throwError(() => new Error('timeout')))
        TestBed.configureTestingModule({
            providers: [
                {provide: TimetableService, useValue: {update}},
                {provide: BlacklistService, useValue: {create: () => of({id: 'blocked'})}}
            ]
        })
        const add = addBlacklistToTimetable$(
            TestBed.inject(TimetableService),
            TestBed.inject(BlacklistService),
            timetable
        )
        const request = add({label: 'Test', date: '2026-02-02', start: '11:00:00', end: '12:00:00', global: false})
        await expect(firstValueFrom(request)).rejects.toThrow('timeout')
        expect(update).toHaveBeenCalledWith(
            'course',
            'timetable',
            expect.objectContaining({localBlacklist: ['blocked']})
        )
        expect(timetable.localBlacklist).toEqual([])
    })

    it.each(['create', 'edit', 'delete'] as const)(
        'does not resend a failed %s when changing the start date',
        async action => {
            const timetable = makeTimetable()
            const update = vi
                .fn<TimetableService['update']>()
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
        }
    )
})
