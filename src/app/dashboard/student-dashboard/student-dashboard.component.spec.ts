import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, Router} from '@angular/router'
import {of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {DashboardService} from '../../services/dashboard.service'
import {LabworkApplicationService} from '../../services/labwork-application.service'
import {StudentDashboardComponent} from './student-dashboard.component'

const course = (id: string) => ({id, abbreviation: id.toUpperCase()})
const labwork = (id: string) => ({id: `lab-${id}`, label: id, course: course(id), entries: []})
const semester = {label: 'WS', start: '2026-09-01', end: '2027-02-28'}

async function create(...responses: (object | Error)[]) {
    const navigate = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {}},
            {provide: Router, useValue: {navigate}},
            {provide: LabworkApplicationService, useValue: {}},
            {
                provide: DashboardService,
                useValue: {
                    getStudentDashboard: () => {
                        const response = responses.shift()!
                        if (response instanceof Error) return throwError(() => response)
                        return of({user: {id: 'student'}, semester, labworks: [], ...response})
                    }
                }
            }
        ]
    })
    await TestBed.compileComponents()
    const fixture = TestBed.createComponent(StudentDashboardComponent)
    await fixture.whenStable()
    return {root: fixture.nativeElement as HTMLElement, navigate}
}

it('shows the calendar, and supervised and own courses that link to the own report card', async () => {
    const {root, navigate} = await create({
        schedules: [labwork('a'), labwork('a')],
        reportCards: [labwork('b'), labwork('b')],
        // An application for another labwork of the course has no report card.
        labworkApplications: [{labwork: {id: 'other', course: 'b'}}],
        evaluationResults: [{course: 'C', semester: 'SS', passed: false}]
    })

    await vi.waitFor(() => expect(root.querySelector('full-calendar')).toBeTruthy())
    expect(root.textContent).toContain('C - SS: nicht bestanden')
    const chips = Array.from(root.querySelectorAll<HTMLElement>('.legend button'))
    expect(chips.map(chip => chip.textContent.trim())).toEqual(['A', 'B'])
    chips[0].click()
    expect(navigate).not.toHaveBeenCalled()
    chips[1].click()
    expect(navigate).toHaveBeenCalledWith(['reportCards/labworks/lab-b/students/student'], {relativeTo: {}})
})

it('tells students without appointments so instead of showing an empty calendar', async () => {
    const {root} = await create({schedules: [], reportCards: [], labworkApplications: [], evaluationResults: []})

    await vi.waitFor(() => expect(root.textContent).toContain('Es gibt aktuell keine Termine!'))
    expect(root.querySelector('full-calendar')).toBeNull()
})

it('offers to load the page again after a failure', async () => {
    const empty = {schedules: [], reportCards: [], labworkApplications: [], evaluationResults: []}
    const {root} = await create(new Error('offline'), empty)
    const alert = root.querySelector('[role=alert]')!
    expect(alert.textContent).toContain('konnte nicht geladen werden')
    alert.querySelector('button')!.click()
    await vi.waitFor(() => expect(root.querySelector('h1')?.textContent).toBe('WS'))
    expect(root.querySelector('[role=alert]')).toBeNull()
})
