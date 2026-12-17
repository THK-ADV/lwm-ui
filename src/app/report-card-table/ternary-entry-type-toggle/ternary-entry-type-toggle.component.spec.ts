import {TestBed} from '@angular/core/testing'
import {of, Subject, throwError} from 'rxjs'
import {vi} from 'vitest'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {TernaryEntryTypeToggleComponent} from './ternary-entry-type-toggle.component'

it('reflects changed entries and sends the selected assessment including a reset', async () => {
    const update = vi.fn(() => of({}))
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(TernaryEntryTypeToggleComponent)
    const setEntry = (bool: boolean | null) =>
        fixture.componentRef.setInput('entry', {
            labwork: {course: 'course'},
            entryTypes: [{id: 'type', entryType: 'Testat', bool}]
        })
    fixture.componentRef.setInput('attr', 'Testat')
    fixture.componentRef.setInput('canApprove', true)
    setEntry(null)
    await fixture.whenStable()
    const buttons = fixture.nativeElement.querySelectorAll('button')
    expect(buttons[1].getAttribute('aria-checked')).toBe('true')
    setEntry(true)
    await fixture.whenStable()
    expect(buttons[2].getAttribute('aria-checked')).toBe('true')
    buttons[0].click()
    buttons[1].click()
    expect(update.mock.calls).toEqual([
        ['course', 'type', expect.objectContaining({bool: false})],
        ['course', 'type', expect.objectContaining({bool: undefined})]
    ])
})

it('shows the last saved assessment again after a failed update', async () => {
    const type = {id: 'type', entryType: 'Testat', bool: false}
    const update = vi
        .fn()
        .mockReturnValueOnce(of({...type, bool: true}))
        .mockReturnValueOnce(throwError(() => new Error('offline')))
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(TernaryEntryTypeToggleComponent)
    const entry = {labwork: {course: 'course'}, entryTypes: [type]}
    fixture.componentRef.setInput('entry', entry)
    fixture.componentRef.setInput('attr', 'Testat')
    fixture.componentRef.setInput('canApprove', true)
    await fixture.whenStable()
    const [failed, neutral, passed] = fixture.nativeElement.querySelectorAll('button')
    passed.click()
    expect(entry.entryTypes[0].bool).toBe(true)
    neutral.click()
    await fixture.whenStable()
    const checked = [failed, neutral, passed].map(button => button.getAttribute('aria-checked'))
    expect(checked).toEqual(['false', 'false', 'true'])
})

it('orders rapid assessments and restores the last success only when the latest change fails', async () => {
    const type = {id: 'type', entryType: 'Testat', bool: null}
    const first = new Subject()
    const second = new Subject()
    const third = new Subject()
    const update = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second).mockReturnValueOnce(third)
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(TernaryEntryTypeToggleComponent)
    const entry = {labwork: {course: 'course'}, entryTypes: [type]}
    fixture.componentRef.setInput('entry', entry)
    fixture.componentRef.setInput('attr', 'Testat')
    fixture.componentRef.setInput('canApprove', true)
    await fixture.whenStable()
    const [failed, , passed] = fixture.nativeElement.querySelectorAll('button')
    passed.click()
    failed.click()
    passed.click()
    expect(update).toHaveBeenCalledOnce()
    first.error(new Error('offline'))
    await fixture.whenStable()
    expect(passed.getAttribute('aria-checked')).toBe('true')
    expect(update).toHaveBeenCalledTimes(2)
    second.next({...type, bool: false})
    second.complete()
    await fixture.whenStable()
    expect(passed.getAttribute('aria-checked')).toBe('true')
    expect(update.mock.calls.map(([, , body]) => body.bool)).toEqual([true, false, true])
    third.error(new Error('offline'))
    await fixture.whenStable()
    expect(failed.getAttribute('aria-checked')).toBe('true')
    expect(entry.entryTypes[0].bool).toBe(false)
})

it('still saves a waiting assessment after the user has left', async () => {
    const type = {id: 'type', entryType: 'Testat', bool: null}
    const first = new Subject()
    const update = vi
        .fn()
        .mockReturnValueOnce(first)
        .mockReturnValueOnce(of({...type, bool: false}))
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(TernaryEntryTypeToggleComponent)
    const entry = {labwork: {course: 'course'}, entryTypes: [type]}
    fixture.componentRef.setInput('entry', entry)
    fixture.componentRef.setInput('attr', 'Testat')
    fixture.componentRef.setInput('canApprove', true)
    await fixture.whenStable()
    const [failed, , passed] = fixture.nativeElement.querySelectorAll('button')
    passed.click()
    failed.click()
    fixture.destroy()
    first.next({...type, bool: true})
    first.complete()
    expect(update.mock.calls.map(([, , body]) => body.bool)).toEqual([true, false])
    expect(entry.entryTypes[0].bool).toBe(false)
})
