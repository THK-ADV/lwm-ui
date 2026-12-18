import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {Time} from '../../models/time.model'
import {DashboardService} from '../../services/dashboard.service'
import {LabworkApplicationService} from '../../services/labwork-application.service'
import {StudentDashboardComponent} from './student-dashboard.component'

const course = (id: string) => ({id, abbreviation: id.toUpperCase()})
const labwork = (id: string) => ({id: `lab-${id}`, label: id, course: course(id), entries: []})
const semester = {label: 'WS', start: '2026-09-01', end: '2027-02-28'}

async function create(dashboard: object) {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            {provide: LabworkApplicationService, useValue: {}},
            {
                provide: DashboardService,
                useValue: {getStudentDashboard: () => of({user: {id: 'student'}, semester, labworks: [], ...dashboard})}
            }
        ]
    })
    await TestBed.compileComponents()
    const fixture = TestBed.createComponent(StudentDashboardComponent)
    await fixture.whenStable()
    return fixture.nativeElement as HTMLElement
}

afterEach(() => vi.useRealTimers())

it('shows the progress of every running labwork and links to the own report card', async () => {
    vi.useFakeTimers({now: new Date(2026, 9, 20, 12), toFake: ['Date']})
    const entry = (assignmentIndex: number, date: Date) => ({
        id: `e${assignmentIndex}`,
        assignmentIndex,
        label: 'Aufgabe',
        room: 'R1',
        date,
        start: Time.fromTimeString('09:00'),
        end: Time.fromTimeString('10:30')
    })
    // The second appointment has been moved behind the third one.
    const entries = [entry(0, new Date(2026, 9, 6)), entry(1, new Date(2026, 10, 17)), entry(2, new Date(2026, 10, 3))]
    const root = await create({
        schedules: [labwork('a')],
        reportCards: [{...labwork('b'), group: 'G', entries}, labwork('empty')],
        labworkApplications: [],
        evaluationResults: [{course: 'C', semester: 'SS', passed: false}]
    })

    await vi.waitFor(() => expect(root.querySelector('full-calendar')).toBeTruthy())
    const [running, empty] = Array.from(root.querySelectorAll('.running a'))
    expect(running.getAttribute('href')).toContain('reportCards/labworks/lab-b/students/student')
    expect(running.querySelector('.summary')?.textContent).toBe('Termin 2 von 3 am 03.11.2026, 09:00 Uhr')
    expect(empty.textContent).toContain('Noch keine Termine')
    const next = root.querySelector('lwm-next-appointments ul')
    expect(next?.querySelectorAll('a')).toHaveLength(1)
    expect(next?.textContent).toContain('3. Aufgabe')
    expect(root.querySelector('.results')?.textContent).toMatch(/C\s*SS[^]*Nicht bestanden/)
})

it('tells students without appointments so instead of showing an empty calendar', async () => {
    const root = await create({schedules: [], reportCards: [], labworkApplications: [], evaluationResults: []})

    await vi.waitFor(() => expect(root.textContent).toContain('Noch keine Termine in diesem Semester'))
    expect(root.querySelector('full-calendar')).toBeNull()
})

it('moves on to the next appointment while the page stays open', async () => {
    vi.useFakeTimers({now: new Date(2026, 9, 20, 10, 29), toFake: ['Date', 'setInterval', 'clearInterval']})
    const entry = (assignmentIndex: number, date: Date) => ({
        id: `e${assignmentIndex}`,
        assignmentIndex,
        label: 'Aufgabe',
        room: 'R1',
        date,
        start: Time.fromTimeString('09:00'),
        end: Time.fromTimeString('10:30')
    })
    const entries = [entry(0, new Date(2026, 9, 20)), entry(1, new Date(2026, 10, 3))]
    const root = await create({
        schedules: [],
        reportCards: [{...labwork('b'), group: 'G', entries}],
        labworkApplications: [],
        evaluationResults: []
    })
    const next = () => root.querySelector('lwm-next-appointments section')?.textContent
    const progress = () => root.querySelector('.summary')?.textContent
    expect(next()).toContain('Heute')
    expect(progress()).toContain('Termin 1 von 2')
    vi.advanceTimersByTime(2 * 60_000)
    await vi.waitFor(() => expect(next()).toContain('3. November'))
    expect(progress()).toContain('Termin 2 von 2')
})
