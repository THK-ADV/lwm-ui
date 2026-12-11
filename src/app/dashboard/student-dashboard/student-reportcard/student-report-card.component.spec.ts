import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {BehaviorSubject, of, Subject, throwError} from 'rxjs'
import {vi} from 'vitest'
import {Time} from '../../../models/time.model'
import {AnnotationService} from '../../../services/annotation.service'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'
import {RescheduleService} from '../../../services/reschedule.service'
import {StudentReportCardComponent} from './student-report-card.component'

const params = (lid: string) => convertToParamMap({sid: 'student', lid})
const entry = (id: string) => ({
    id, labwork: {id, label: id}, assignmentIndex: 0, label: 'Aufgabe', entryTypes: [],
    date: new Date(), start: Time.fromTimeString('10:00'), end: Time.fromTimeString('11:00'), room: {label: 'R'}
})

function setup() {
    const paramMap = new BehaviorSubject(params('first'))
    const fromStudent = vi.fn()
    const getForStudent = vi.fn()
    const all = vi.fn()
    TestBed.configureTestingModule({providers: [
        {provide: ActivatedRoute, useValue: {paramMap}},
        {provide: ReportCardEntryService, useValue: {fromStudent}},
        {provide: AnnotationService, useValue: {getForStudent}},
        {provide: RescheduleService, useValue: {all}}
    ]})
    const fixture = TestBed.createComponent(StudentReportCardComponent)
    return {fixture, paramMap, fromStudent, getForStudent, all}
}

it('skips follow-up requests for an empty report card', async () => {
    const {fixture, fromStudent, getForStudent, all} = setup()
    fromStudent.mockReturnValue(of([]))
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain('Kein Notenheft vorhanden')
    expect(getForStudent).not.toHaveBeenCalled()
    expect(all).not.toHaveBeenCalled()
})

it('cancels pending requests on navigation and ignores annotations for unrelated entries', async () => {
    const {fixture, paramMap, fromStudent, getForStudent, all} = setup()
    const pending = new Subject()
    fromStudent.mockImplementation((_, id) => of([entry(id)]))
    all.mockReturnValueOnce(pending).mockReturnValue(of([]))
    getForStudent.mockReturnValueOnce(pending).mockReturnValue(of([
        {reportCardEntry: 'first'},
        {reportCardEntry: 'second', message: 'Gut', lastModified: new Date(), author: {lastname: 'Test'}}
    ]))
    fixture.detectChanges()
    await vi.waitFor(() => expect(pending.observers.length).toBe(2))
    expect(fixture.nativeElement.textContent).not.toContain('Kein Notenheft')
    paramMap.next(params('second'))
    await fixture.whenStable()
    expect(pending.observed).toBe(false)
    expect(getForStudent.mock.calls).toEqual([['first'], ['second']])
    expect(fixture.nativeElement.textContent).toContain('Gut')
    expect(fixture.componentInstance.table.value()?.dataSource.data[0].entry.id).toBe('second')
})

it('retries failed reschedules without fetching annotations again', async () => {
    const {fixture, fromStudent, getForStudent, all} = setup()
    fromStudent.mockReturnValue(of([entry('first')]))
    all.mockReturnValueOnce(throwError(() => new Error())).mockReturnValue(of([]))
    getForStudent.mockReturnValue(of([]))
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain('Keine Annotationen vorhanden')
    fixture.nativeElement.querySelector('button').click()
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain('Aufgabe')
    expect(getForStudent).toHaveBeenCalledTimes(1)
})
