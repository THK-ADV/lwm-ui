import {BreakpointObserver} from '@angular/cdk/layout'
import {TestBed} from '@angular/core/testing'
import {By} from '@angular/platform-browser'
import {FullCalendarComponent} from '@fullcalendar/angular'
import {BehaviorSubject} from 'rxjs'
import {Time} from '../../models/time.model'
import {TimetableAtom} from '../../models/timetable'
import {AbstractTimetableViewComponent} from './abstract-timetable-view.component'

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
        providers: [{provide: BreakpointObserver, useValue: {observe: () => media}}]
    })
    const fixture = TestBed.createComponent(AbstractTimetableViewComponent)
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
