import {LiveAnnouncer} from '@angular/cdk/a11y'
import {TestBed} from '@angular/core/testing'
import {vi} from 'vitest'
import {AlertService} from './alert.service'

afterEach(() => vi.useRealTimers())

it('tells a problem once and keeps it until it is dismissed, while successes disappear', () => {
    vi.useFakeTimers()
    const announce = vi.fn()
    TestBed.configureTestingModule({providers: [{provide: LiveAnnouncer, useValue: {announce}}]})
    const service = TestBed.inject(AlertService)
    service.reportLWMError({status: 0, message: 'x'})
    service.reportLWMError({status: 0, message: 'y'})
    service.reportSuccess('Gespeichert.')
    service.reportSuccess('Gespeichert.')
    expect(service.alerts().map(alert => alert.type)).toEqual(['error', 'success', 'success'])
    expect(announce.mock.calls).toEqual([
        [expect.stringContaining('nicht erreichbar'), 'assertive'],
        ['Gespeichert.'],
        ['Gespeichert.']
    ])
    vi.runAllTimers()
    const [problem, ...rest] = service.alerts()
    expect(rest).toEqual([])
    expect(problem.message).toContain('nicht erreichbar')
    service.close(problem)
    expect(service.alerts()).toEqual([])
})
