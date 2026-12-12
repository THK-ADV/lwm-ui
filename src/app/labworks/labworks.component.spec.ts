import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {MatExpansionPanel} from '@angular/material/expansion'
import {By} from '@angular/platform-browser'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {CourseService} from '../services/course.service'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {LabworkService} from '../services/labwork.service'
import {SemesterService} from '../services/semester.service'
import {LabworkSemesterDirective} from './labwork-semester.directive'
import {LabworksComponent} from './labworks.component'

it('loads counts once per opened semester and keeps the tables independent', async () => {
    const course = {id: 'course', lecturer: {firstname: 'A', lastname: 'B'}}
    const current = {id: 'current', start: new Date(2026, 3, 1)}
    const past = {id: 'past', start: new Date(2025, 3, 1)}
    const labworks = [
        {id: 'a', label: 'A', course, semester: past},
        {id: 'b', label: 'B', course, semester: current},
        {id: 'c', label: 'C', course, semester: current}
    ]
    const count = vi.fn((_: string, id: string) => id === 'a' ? throwError(() => new Error()) : of(2))
    TestBed.configureTestingModule({providers: [
        {provide: UserContext, useValue: {canManageCourse: () => false, isAdmin: () => false}},
        {provide: ActivatedRoute, useValue: {
            paramMap: of(convertToParamMap({cid: course.id}))
        }},
        {provide: CourseService, useValue: {get: () => of(course)}},
        {provide: SemesterService, useValue: {current: () => of(current)}},
        {provide: LabworkService, useValue: {getAll: () => of(labworks)}},
        {provide: LabworkApplicationService, useValue: {count}}
    ]})
    const fixture = TestBed.createComponent(LabworksComponent)
    await fixture.whenStable()
    const panels = fixture.debugElement.queryAll(By.directive(MatExpansionPanel))
    const [active, history] = panels.map(el => el.injector.get(LabworkSemesterDirective))
    expect(count.mock.calls).toEqual([['course', 'b'], ['course', 'c']])
    expect(active.total()).toBe(4)
    expect(active.table.sort).toBeTruthy()

    panels[1].injector.get(MatExpansionPanel).open()
    await fixture.whenStable()
    expect(history.table.data[0].applications).toBeNull()
    expect(history.total()).toBeUndefined()
    expect(history.table.sort).toBeTruthy()
    expect(history.table.sort).not.toBe(active.table.sort)
    panels[0].injector.get(MatExpansionPanel).open()
    await fixture.whenStable()
    expect(count).toHaveBeenCalledTimes(3)
    expect(active.table.data.map(row => row.label)).toEqual(['B', 'C'])
})
