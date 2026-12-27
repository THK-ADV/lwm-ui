import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {BehaviorSubject, of, Subject, throwError} from 'rxjs'
import {vi} from 'vitest'
import {Time} from '../../../models/time.model'
import {UserContext} from '../../../security/user-context'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'
import {StudentReportCardComponent} from './student-report-card.component'

const params = (lid: string) => convertToParamMap({sid: 'student', lid})
const slot = {
    date: new Date(),
    start: Time.fromTimeString('10:00'),
    end: Time.fromTimeString('11:00'),
    room: {label: 'R1'}
}
const row = (id: string, rest = {}) => ({
    entry: {...slot, id, labwork: {label: id, course: 'course'}, assignmentIndex: 0, label: 'Aufgabe', entryTypes: []},
    reschedules: [],
    annotations: [],
    ...rest
})

function setup() {
    const paramMap = new BehaviorSubject(params('first'))
    const own = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {}},
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: ReportCardEntryService, useValue: {own}}
        ]
    })
    const fixture = TestBed.createComponent(StudentReportCardComponent)
    return {fixture, paramMap, own, text: () => fixture.nativeElement.textContent}
}

it('tells that there is no report card', async () => {
    const {fixture, own, text} = setup()
    own.mockReturnValue(of([]))
    await fixture.whenStable()
    expect(text()).toContain('Kein Notenheft vorhanden')
    expect(text()).not.toContain('Annotationen')
})

it('shows moves and annotations of the current labwork only', async () => {
    const {fixture, paramMap, own, text} = setup()
    const pending = new Subject()
    own.mockReturnValueOnce(pending).mockReturnValue(
        of([
            row('second', {
                reschedules: [{...slot, room: {label: 'R2'}, lastModified: new Date()}],
                annotations: [{message: 'Gut', lastModified: new Date(), author: {lastname: 'Test', firstname: 'T'}}]
            }),
            row('third')
        ])
    )
    fixture.detectChanges()
    await vi.waitFor(() => expect(pending.observed).toBe(true))
    expect(text()).toContain('Notenheft wird geladen')
    paramMap.next(params('second'))
    await fixture.whenStable()
    expect(pending.observed).toBe(false)
    expect(own.mock.calls).toEqual([['first'], ['second']])
    expect(text()).toContain('Praktikumsdaten zu second')
    expect(text()).toContain('R2')
    expect(fixture.componentInstance.annotations()).toHaveLength(1)
    expect(text()).toContain('Gut (Test, T)')
})

it('retries after a failure', async () => {
    const {fixture, own, text} = setup()
    own.mockReturnValueOnce(throwError(() => new Error())).mockReturnValue(of([row('first')]))
    await fixture.whenStable()
    fixture.nativeElement.querySelector('button').click()
    await fixture.whenStable()
    expect(text()).toContain('Aufgabe')
    expect(text()).toContain('Keine Annotationen vorhanden')
})
