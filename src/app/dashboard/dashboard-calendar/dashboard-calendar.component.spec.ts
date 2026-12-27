import {BreakpointObserver} from '@angular/cdk/layout'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {By} from '@angular/platform-browser'
import {ActivatedRoute, Router} from '@angular/router'
import {FullCalendarComponent} from '@fullcalendar/angular'
import {EventInput} from '@fullcalendar/core'
import {BehaviorSubject, Observable, of} from 'rxjs'
import {vi} from 'vitest'
import {DashboardReportCard, DashboardSchedule} from '../../models/dashboard.model'
import {Time} from '../../models/time.model'
import {DashboardCalendarComponent} from './dashboard-calendar.component'

const slot = {
    date: new Date(2026, 9, 1),
    start: Time.fromTimeString('08:00'),
    end: Time.fromTimeString('09:30')
}
const card = (group: string | null): DashboardReportCard => ({
    id: 'lab',
    label: 'AP',
    course: {id: 'a', abbreviation: 'A'},
    group,
    entries: [{...slot, label: 'Sorting', assignmentIndex: 1, room: 'R1'}]
})
const schedule: DashboardSchedule = {
    id: 'lab2',
    label: 'BS',
    course: {id: 'b', abbreviation: 'B'},
    entries: [{...slot, id: 'entry', room: 'R2', group: 'C', supervisors: 'A. Alpha, B. Beta'}]
}
const semester = {label: 'WS', start: '2026-09-01', end: '2027-02-28'}

async function create(media: Observable<{matches: boolean}> = of({matches: false})) {
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {}},
            {provide: BreakpointObserver, useValue: {observe: () => media}},
            {provide: Router, useValue: {navigate: vi.fn()}}
        ]
    })
    const fixture = TestBed.createComponent(DashboardCalendarComponent)
    fixture.componentRef.setInput('semester', semester)
    fixture.componentRef.setInput('schedules', [schedule])
    fixture.componentRef.setInput('reportCards', [card('G'), card(null)])
    fixture.componentRef.setInput('studentId', 'student')
    await fixture.whenStable()
    return fixture
}

const calendarOf = (fixture: ComponentFixture<DashboardCalendarComponent>) =>
    fixture.debugElement.query(By.directive(FullCalendarComponent)).injector.get(FullCalendarComponent).getApi()

it('shows report cards and appointments with titles for the selected view', async () => {
    const fixture = await create()
    const component = fixture.componentInstance
    const events = () => component.calendarOptions().events as EventInput[]

    expect(events().map(event => [event.title, event.extendedProps?.path])).toEqual([
        ['#2 AP in R1 (Grp. G)', 'reportCards/labworks/lab/students/student'],
        ['#2 AP in R1', 'reportCards/labworks/lab/students/student'],
        ['BS in R2 (Grp. C)', '/e/courses/b/scheduleEntries/entry']
    ])
    expect(events()[0]).toMatchObject({start: new Date(2026, 9, 1, 8), end: new Date(2026, 9, 1, 9, 30)})

    fixture.nativeElement.querySelector('.fc-list-button').click()
    await fixture.whenStable()
    expect(events().map(event => event.title)).toEqual([
        '#2 AP in R1: Sorting Gruppe G',
        '#2 AP in R1: Sorting',
        'BS in R2 (Grp. C): A. Alpha, B. Beta'
    ])

    const entries = schedule.entries.map(entry => ({...entry, supervisors: null}))
    fixture.componentRef.setInput('schedules', [{...schedule, entries}])
    expect(events()[2].title).toBe('BS in R2 (Grp. C)')
})

it('shows appointments on the last day of the semester', async () => {
    const fixture = await create()
    fixture.componentRef.setInput('semester', {...semester, end: '2026-10-01'})
    await fixture.whenStable()
    expect(fixture.nativeElement.querySelectorAll('.fc-event')).toHaveLength(3)
})

it('keeps the displayed date when entries of the same semester are reloaded', async () => {
    const fixture = await create()
    const calendar = calendarOf(fixture)
    const date = new Date(2026, 10, 18)
    calendar.gotoDate(date)
    fixture.componentRef.setInput('semester', {...semester})
    fixture.componentRef.setInput('schedules', [])
    await fixture.whenStable()

    expect(calendar.getDate()).toEqual(date)
    expect(calendar.getEvents()).toHaveLength(2)
})

it('starts with the list on phones and names only the course in the month', async () => {
    const fixture = await create(of({matches: true}))
    const titles = () => (fixture.componentInstance.calendarOptions().events as EventInput[]).map(event => event.title)
    expect(fixture.nativeElement.querySelector('.fc-listMonth-view')).toBeTruthy()
    expect(titles()[0]).toBe('#2 AP in R1: Sorting Gruppe G')

    fixture.nativeElement.querySelector('.fc-month-button').click()
    await fixture.whenStable()
    expect(fixture.nativeElement.querySelector('.fc-dayGridMonth-view')).toBeTruthy()
    expect(titles()).toEqual(['A', 'A', 'B'])
})

it('adapts the selected list to rotation while preserving the date and an explicit month choice', async () => {
    const media = new BehaviorSubject({matches: false})
    const fixture = await create(media)
    const calendar = calendarOf(fixture)
    const rotate = async (matches: boolean) => {
        media.next({matches})
        await fixture.whenStable()
    }
    fixture.nativeElement.querySelector('.fc-list-button').click()
    await fixture.whenStable()
    expect(calendar.view.type).toBe('listWeek')
    const date = new Date(2026, 10, 18)
    calendar.gotoDate(date)
    await rotate(true)
    expect(calendar.view.type).toBe('listMonth')
    expect(calendar.getDate()).toEqual(date)
    await rotate(false)
    expect(calendar.view.type).toBe('listWeek')
    expect(calendar.getDate()).toEqual(date)
    fixture.nativeElement.querySelector('.fc-month-button').click()
    await rotate(true)
    expect(calendar.view.type).toBe('dayGridMonth')
})
