import {TestBed} from '@angular/core/testing'
import {ActivatedRoute} from '@angular/router'
import {Subject, of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {DashboardService} from '../../services/dashboard.service'
import {EmployeeDashboardComponent} from './employee-dashboard.component'

it('cancels stale calendar requests and keeps listening after a failed toggle', async () => {
    const pending = new Subject()
    const course = {id: 'course'}
    const schedule = {course, entries: []}
    const getEmployeeDashboard = vi
        .fn()
        .mockReturnValueOnce(pending)
        .mockReturnValueOnce(throwError(() => new Error('offline')))
        .mockReturnValueOnce(of({schedules: [schedule, schedule]}))
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {}},
            {provide: DashboardService, useValue: {getEmployeeDashboard}}
        ]
    }).overrideComponent(EmployeeDashboardComponent, {set: {template: '', imports: []}})
    await TestBed.compileComponents()
    const fixture = TestBed.createComponent(EmployeeDashboardComponent)
    await fixture.whenStable()
    expect(pending.observed).toBe(true)
    fixture.componentInstance.ownEntriesOnly.set(false)
    await fixture.whenStable()
    expect(pending.observed).toBe(false)
    fixture.componentInstance.ownEntriesOnly.set(true)
    await fixture.whenStable()
    expect(getEmployeeDashboard.mock.calls).toEqual([[true], [false], [true]])
    expect(fixture.componentInstance.courses()).toEqual([course])
})
