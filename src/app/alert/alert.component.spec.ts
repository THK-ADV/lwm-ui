import {TestBed} from '@angular/core/testing'
import {vi} from 'vitest'
import {AlertService} from '../services/alert.service'
import {AlertComponent} from './alert.component'

it('stacks alerts and closes the chosen one', async () => {
    const fixture = TestBed.createComponent(AlertComponent)
    const root: HTMLElement = fixture.nativeElement
    const alerts = () => Array.from(root.querySelectorAll('[role=alert]'))
    const service = TestBed.inject(AlertService)
    service.reportSuccess('gespeichert')
    service.reportError(new Error('fehlgeschlagen'))
    await fixture.whenStable()
    expect(alerts().map(a => [a.classList.contains('alert-danger'), a.textContent.trim()])).toEqual([
        [false, 'gespeichert'],
        [true, 'fehlgeschlagen']
    ])

    alerts()[0].querySelector<HTMLElement>('button[aria-label="Schließen"]')!.click()
    await fixture.whenStable()
    expect(alerts().map(a => a.textContent.trim())).toEqual(['fehlgeschlagen'])
})

it('closes each alert after a while, even if more arrive', () => {
    vi.useFakeTimers()
    try {
        const {alerts} = TestBed.createComponent(AlertComponent).componentInstance
        const service = TestBed.inject(AlertService)
        service.reportSuccess('eins')
        vi.advanceTimersByTime(2000)
        service.reportSuccess('zwei')
        vi.advanceTimersByTime(1500)
        expect(alerts().map(alert => alert.lines)).toEqual([['zwei']])
        vi.advanceTimersByTime(1500)
        expect(alerts()).toEqual([])
    } finally {
        vi.useRealTimers()
    }
})
