import {TestBed} from '@angular/core/testing'
import {vi} from 'vitest'
import {AlertService} from '../services/alert.service'
import {AlertComponent} from './alert.component'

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
