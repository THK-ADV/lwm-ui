import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {ReportCardEntryType} from '../../models/report-card-entry.model'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {TernaryEntryTypeToggleComponent} from './ternary-entry-type-toggle.component'

async function setup(update: unknown, type: object) {
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(TernaryEntryTypeToggleComponent)
    const entry = {labwork: {course: 'course'}, entryTypes: [type as ReportCardEntryType]}
    fixture.componentRef.setInput('entry', entry)
    fixture.componentRef.setInput('attr', 'Testat')
    fixture.componentRef.setInput('canApprove', true)
    await fixture.whenStable()
    return {fixture, entry, buttons: fixture.nativeElement.querySelectorAll('button')}
}

it('reflects changed entries and sends the selected assessment including a reset', async () => {
    const update = vi.fn(() => of({}))
    const type = {id: 'type', entryType: 'Testat', bool: null}
    const {fixture, entry, buttons} = await setup(update, type)
    expect(buttons[1].getAttribute('aria-checked')).toBe('true')
    fixture.componentRef.setInput('entry', {...entry, entryTypes: [{...type, bool: true}]})
    await fixture.whenStable()
    expect(buttons[2].getAttribute('aria-checked')).toBe('true')
    buttons[0].click()
    buttons[1].click()
    expect(update.mock.calls).toEqual([
        ['course', 'type', expect.objectContaining({bool: false})],
        ['course', 'type', expect.objectContaining({bool: undefined})]
    ])
})

it('orders rapid assessments and restores the last success only when the latest change fails', async () => {
    const type = {id: 'type', entryType: 'Testat', bool: null}
    const first = new Subject()
    const second = new Subject()
    const third = new Subject()
    const update = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second).mockReturnValueOnce(third)
    const {fixture, entry, buttons} = await setup(update, type)
    const [failed, , passed] = buttons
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
    const {fixture, entry, buttons} = await setup(update, type)
    const [failed, , passed] = buttons
    passed.click()
    failed.click()
    fixture.destroy()
    first.next({...type, bool: true})
    first.complete()
    expect(update.mock.calls.map(([, , body]) => body.bool)).toEqual([true, false])
    expect(entry.entryTypes[0].bool).toBe(false)
})
