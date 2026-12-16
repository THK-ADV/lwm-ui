import {firstValueFrom, of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {TestBed} from '@angular/core/testing'
import {LabworkAtom} from '../models/labwork.model'
import {BlacklistService} from '../services/blacklist.service'
import {TimetableService} from '../services/timetable.service'
import {fetchOrCreateTimetable} from './labwork-chain-view-model'

function setup(existing: object | null) {
    const create = vi.fn(() => of({id: 'created'}))
    const getBlacklists = vi.fn(() => of([{id: 'holiday'}]))
    TestBed.configureTestingModule({
        providers: [
            {provide: TimetableService, useValue: {get: () => of(existing), create}},
            {provide: BlacklistService, useValue: {getAllWithFilter: getBlacklists}}
        ]
    })
    const labwork = new Subject<LabworkAtom>()
    const timetable = firstValueFrom(
        fetchOrCreateTimetable(
            TestBed.inject(TimetableService),
            TestBed.inject(BlacklistService),
            'course',
            'lab',
            labwork
        )
    )
    return {create, labwork, timetable}
}

it('shows an existing timetable without waiting for the labwork', async () => {
    const {create, timetable} = setup({id: 'existing'})
    expect(await timetable).toEqual({id: 'existing'})
    expect(create).not.toHaveBeenCalled()
})

it('creates a missing timetable with the global blacklists of the semester', async () => {
    const {create, labwork, timetable} = setup(null)
    expect(create).not.toHaveBeenCalled()
    labwork.next({
        id: 'lab',
        course: {id: 'course'},
        semester: {start: new Date(2026, 2, 1), end: new Date(2026, 7, 31)}
    } as LabworkAtom)
    expect(await timetable).toEqual({id: 'created'})
    expect(create).toHaveBeenCalledExactlyOnceWith('course', {
        labwork: 'lab',
        start: '2026-03-01',
        entries: [],
        localBlacklist: ['holiday']
    })
})
