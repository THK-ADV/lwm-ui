import {BreakpointObserver} from '@angular/cdk/layout'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {By} from '@angular/platform-browser'
import {FullCalendarComponent} from '@fullcalendar/angular'
import {BehaviorSubject, firstValueFrom, Observable, of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {Time} from '../../../models/time.model'
import {TimetableAtom} from '../../../models/timetable'
import {AuthorityService} from '../../../services/authority.service'
import {RoomService} from '../../../services/room.service'
import {TimetableService} from '../../../services/timetable.service'
import {TimetableEditComponent} from './timetable-edit.component'

const timetable: TimetableAtom = {
    id: 'timetable',
    start: new Date(2026, 9, 12),
    localBlacklist: [],
    labwork: {id: 'lab', course: 'course'},
    entries: [1, 3].map(dayIndex => ({
        room: {id: 'room', label: 'R' + dayIndex},
        supervisor: [],
        dayIndex,
        start: Time.fromTimeString('09:00:00'),
        end: Time.fromTimeString('10:00:00')
    }))
}

async function create(phone: boolean) {
    const media = new BehaviorSubject({matches: phone, breakpoints: {}})
    TestBed.configureTestingModule({
        providers: [
            {provide: BreakpointObserver, useValue: {observe: () => media}},
            {provide: TimetableService, useValue: {}},
            {provide: AuthorityService, useValue: {}},
            {provide: RoomService, useValue: {}}
        ]
    })
    const fixture = TestBed.createComponent(TimetableEditComponent)
    fixture.componentRef.setInput('labwork', {label: 'AP'})
    fixture.componentRef.setInput('timetable', timetable)
    fixture.componentRef.setInput('canEdit', true)
    await fixture.whenStable()
    const root: HTMLElement = fixture.nativeElement
    const calendar = (
        fixture.debugElement.query(By.directive(FullCalendarComponent)).componentInstance as FullCalendarComponent
    ).getApi()
    const show = async (label: string) => {
        Array.from(root.querySelectorAll<HTMLElement>('.days button'))
            .find(button => button.textContent.trim() === label)!
            .click()
        await fixture.whenStable()
    }
    const days = () => Array.from(root.querySelectorAll<HTMLElement>('.fc-timegrid-col[data-date]')).length
    const rooms = () =>
        Array.from(root.querySelectorAll('.fc-event'), event => /R\d/.exec(event.textContent)?.[0]).sort()
    return {fixture, root, calendar, show, days, rooms, media}
}

it('shows the entries of the chosen day or of the week on phones', async () => {
    const {show, days, rooms, media, fixture} = await create(true)

    await show('Mo')
    expect([days(), rooms()]).toEqual([1, ['R1']])
    await show('Di')
    expect([days(), rooms()]).toEqual([1, []])
    await show('Mi')
    expect([days(), rooms()]).toEqual([1, ['R3']])
    await show('Woche')
    expect([days(), rooms()]).toEqual([5, ['R1', 'R3']])

    await show('Mi')
    media.next({matches: false, breakpoints: {}})
    await fixture.whenStable()
    expect([days(), rooms()]).toEqual([5, ['R1', 'R3']])
})

it('removes the placeholder of a new entry once editing resumes', async () => {
    const {fixture, root, calendar} = await create(false)
    expect(root.querySelector('.days')).toBeNull()
    const start = calendar.getEvents()[0].start!
    const at = (hour: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate(), hour)
    calendar.select(at(11), at(12))
    expect(root.querySelector('.fc-event-mirror')).toBeTruthy()

    fixture.componentRef.setInput('canEdit', false)
    await fixture.whenStable()
    fixture.componentRef.setInput('canEdit', true)
    await fixture.whenStable()
    expect(root.querySelector('.fc-event-mirror')).toBeNull()
})

it.each([
    ['create', {kind: 'update', room: {id: 'new'}, supervisors: []}, ['09:00:00', '09:00:00', '11:00:00']],
    ['edit', {kind: 'update', room: {id: 'new'}, supervisors: []}, ['09:00:00', '09:00:00']],
    ['move', undefined, ['11:00:00', '09:00:00']],
    ['delete', {kind: 'delete'}, ['09:00:00']]
] as const)('does not resend a failed %s when changing the start date', async (action, result, requested) => {
    const update = vi
        .fn<TimetableService['update']>()
        .mockReturnValueOnce(throwError(() => new Error('timeout')))
        .mockReturnValueOnce(of(timetable))
    TestBed.configureTestingModule({
        providers: [
            {provide: MatDialog, useValue: {open: () => ({afterClosed: () => of(result)})}},
            {provide: TimetableService, useValue: {update}},
            {provide: AuthorityService, useValue: {getAuthoritiesForCourse: () => of([])}},
            {provide: RoomService, useValue: {getAll: () => of([])}}
        ]
    })
    const fixture = TestBed.createComponent(TimetableEditComponent)
    fixture.componentRef.setInput('labwork', {course: {id: 'course'}})
    fixture.componentRef.setInput('timetable', timetable)
    fixture.componentRef.setInput('canEdit', true)
    await fixture.whenStable()
    const editor = fixture.componentInstance
    const changes: (() => Observable<TimetableAtom>)[] = []
    editor.timetableChange.subscribe(change => changes.push(change))
    const slot = [new Date(2026, 1, 2, 11), new Date(2026, 1, 2, 12)] as const
    const actions = {
        create: () => editor.onDateSelection(...slot),
        edit: () => editor.onEventClick(0),
        move: () => editor.onTimeChange(0, ...slot),
        delete: () => editor.onEventClick(0)
    }

    actions[action]()
    editor.onStartDateChange(new Date(2026, 1, 9))
    await expect(firstValueFrom(changes[0]())).rejects.toThrow('timeout')
    const {entries} = update.mock.calls[0][2]
    expect(entries.map(e => e.start)).toEqual(requested)
    expect(entries.filter(e => e.room === 'new')).toHaveLength(result?.kind === 'update' ? 1 : 0)

    await firstValueFrom(changes[1]())
    const unchanged = {room: 'room', supervisor: [], start: '09:00:00', end: '10:00:00'}
    expect(update.mock.calls[1][2]).toMatchObject({
        start: '2026-02-09',
        entries: [
            {...unchanged, dayIndex: 1},
            {...unchanged, dayIndex: 3}
        ]
    })
})
