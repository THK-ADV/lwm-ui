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
        .mockReturnValueOnce(new Subject())
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {}},
            {provide: DashboardService, useValue: {getEmployeeDashboard}}
        ]
    }).overrideComponent(EmployeeDashboardComponent, {set: {template: '', imports: []}})
    await TestBed.compileComponents()
    const fixture = TestBed.createComponent(EmployeeDashboardComponent)
    // A pending request keeps the fixture from becoming stable.
    const tick = () => {
        fixture.detectChanges()
        return Promise.resolve()
    }
    await tick()
    expect(pending.observed).toBe(true)
    fixture.componentInstance.ownEntriesOnly.set(false)
    await tick()
    expect(pending.observed).toBe(false)
    expect(fixture.componentInstance.request.error()).toBeTruthy()
    fixture.componentInstance.ownEntriesOnly.set(true)
    await tick()
    expect(getEmployeeDashboard.mock.calls).toEqual([[true], [false], [true]])
    expect(fixture.componentInstance.courses()).toEqual([course])
    // The calendar must not disappear while the other appointments load.
    fixture.componentInstance.ownEntriesOnly.set(false)
    await tick()
    expect(getEmployeeDashboard).toHaveBeenCalledTimes(4)
    expect(fixture.componentInstance.courses()).toEqual([course])
})
