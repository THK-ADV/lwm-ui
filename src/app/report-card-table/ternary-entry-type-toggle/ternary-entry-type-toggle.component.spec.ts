import {TestBed} from '@angular/core/testing'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {TernaryEntryTypeToggleComponent} from './ternary-entry-type-toggle.component'

it('reflects changed entries and sends the selected assessment including a reset', async () => {
    const update = vi.fn(() => of({}))
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(TernaryEntryTypeToggleComponent)
    const setEntry = (bool: boolean | null) => fixture.componentRef.setInput('entry', {
        labwork: {course: 'course'}, entryTypes: [{id: 'type', entryType: 'Testat', bool}]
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
