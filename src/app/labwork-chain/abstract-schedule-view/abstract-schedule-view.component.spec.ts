import {BreakpointObserver} from '@angular/cdk/layout'
import {TestBed} from '@angular/core/testing'
import {BehaviorSubject} from 'rxjs'
import {AbstractScheduleViewComponent} from './abstract-schedule-view.component'

it('keeps the schedule date and adapts titles and list ranges across breakpoints', async () => {
    const media = new BehaviorSubject({matches: false})
    TestBed.configureTestingModule({providers: [{provide: BreakpointObserver, useValue: {observe: () => media}}]})
    const fixture = TestBed.createComponent(AbstractScheduleViewComponent)
    const start = new Date(2026, 10, 18)
    fixture.componentRef.setInput('labwork', {semester: {start: '2026-09-01', end: '2027-02-28'}})
    fixture.componentRef.setInput('timetable', {start, localBlacklist: []})
    fixture.componentRef.setInput('dates', [
        {
            start,
            title: 'AP in R1 (Grp. A)',
            extendedProps: {group: {label: 'A'}, roomLabel: 'R1', supervisorLabel: 'A. Alpha'}
        }
    ])
    await fixture.whenStable()
    const schedule = fixture.componentInstance
    const api = schedule.calendar().getApi()
    expect(schedule.allDates()[0].title).toBe('AP in R1 (Grp. A)')
    media.next({matches: true})
    await fixture.whenStable()
    expect(api.view.type).toBe('dayGridMonth')
    expect(schedule.allDates()[0].title).toBe('Grp. A')
    fixture.nativeElement.querySelector('.fc-list-button').click()
    await fixture.whenStable()
    expect(api.view.type).toBe('listMonth')
    media.next({matches: false})
    await fixture.whenStable()
    expect(api.view.type).toBe('listWeek')
    expect(api.getDate()).toEqual(start)
    expect(schedule.allDates()[0].title).toBe('Grp. A - R1: A. Alpha')
    fixture.nativeElement.querySelector('.fc-month-button').click()
    await fixture.whenStable()
    expect(schedule.allDates()[0].title).toBe('AP in R1 (Grp. A)')
})
