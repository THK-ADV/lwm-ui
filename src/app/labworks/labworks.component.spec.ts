import {UserContext} from '../security/user-context'
import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {MatExpansionPanel} from '@angular/material/expansion'
import {By} from '@angular/platform-browser'
import {ActivatedRoute, convertToParamMap, Router} from '@angular/router'
import {of} from 'rxjs'
import {afterEach, expect, it, vi} from 'vitest'
import {CourseService} from '../services/course.service'
import {LabworkService} from '../services/labwork.service'
import {LabworkSemesterDirective} from './labwork-semester.directive'
import {LabworksComponent} from './labworks.component'

afterEach(() => vi.useRealTimers())

it.each([
    ['the first day', new Date(2026, 3, 1, 0, 5)],
    ['the last day', new Date(2026, 8, 30, 23, 55)]
])('opens the current semester on %s and shows the applications per semester', async (_, now) => {
    vi.useFakeTimers({now, toFake: ['Date']})
    const course = {id: 'course', lecturer: {firstname: 'A', lastname: 'B'}}
    const current = {id: 'current', start: new Date(2026, 3, 1), end: new Date(2026, 8, 30)}
    const past = {id: 'past', start: new Date(2025, 9, 1), end: new Date(2026, 2, 31)}
    const labworks = [
        {id: 'a', label: 'A', course, semester: past, applications: null},
        {id: 'c', label: 'C', course, semester: current, applications: 0},
        {id: 'b', label: 'B', course, semester: current, applications: 2}
    ]
    const manager = signal(true)
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {canManageCourse: manager, canViewLabwork: manager, isAdmin: manager}},
            {
                provide: ActivatedRoute,
                useValue: {
                    paramMap: of(convertToParamMap({cid: course.id}))
                }
            },
            {provide: CourseService, useValue: {get: () => of(course)}},
            {provide: LabworkService, useValue: {getAll: () => of(labworks)}}
        ]
    })
    const fixture = TestBed.createComponent(LabworksComponent)
    await fixture.whenStable()
    expect(fixture.componentInstance.labworkActions()).toContain('edit')
    expect(fixture.componentInstance.labworkActions()).not.toContain('delete')
    const panels = fixture.debugElement.queryAll(By.directive(MatExpansionPanel))
    const [active, history] = panels.map(el => el.injector.get(LabworkSemesterDirective))
    expect(panels.map(el => el.injector.get(MatExpansionPanel).expanded)).toEqual([true, false])
    expect(active.total()).toBe(2)
    expect(active.table.sort).toBeTruthy()
    expect(active.table.data.map(row => row.label)).toEqual(['B', 'C'])

    panels[1].injector.get(MatExpansionPanel).open()
    await fixture.whenStable()
    expect(history.total()).toBeUndefined()
    expect(panels[1].nativeElement.textContent).toContain('Nicht verfügbar')
    expect(history.table.sort).not.toBe(active.table.sort)

    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
    const row = panels[0].nativeElement.querySelector('tr.mat-mdc-row')
    row.click()
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['labworks', 'b', 'chain'], expect.anything())
    manager.set(false)
    await fixture.whenStable()
    expect(row.querySelector('button')).toBeNull()
    row.click()
    expect(navigate).toHaveBeenCalledOnce()
})
