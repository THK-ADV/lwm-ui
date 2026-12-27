import {TestBed} from '@angular/core/testing'
import {DateAdapter, MAT_DATE_FORMATS} from '@angular/material/core'
import {LWMDateAdapter} from './lwmdate-adapter'

it('speaks German in the date picker', () => {
    TestBed.configureTestingModule({providers: LWMDateAdapter.defaultProviders()})
    const adapter: DateAdapter<Date> = TestBed.inject(DateAdapter)
    const {display} = TestBed.inject(MAT_DATE_FORMATS)
    const date = new Date(2026, 1, 1)
    expect(adapter.format(date, display.dateInput)).toBe('01.02.2026')
    expect(adapter.format(date, display.monthYearLabel)).toBe('Feb. 2026')
    expect(adapter.format(date, display.dateA11yLabel)).toBe('1. Februar 2026')
    expect(adapter.getDayOfWeekNames('long')[1]).toBe('Montag')
    expect(adapter.getMonthNames('long')[2]).toBe('März')
    expect(adapter.getFirstDayOfWeek()).toBe(1)
})
