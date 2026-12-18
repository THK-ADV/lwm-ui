import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {MatExpansionPanel} from '@angular/material/expansion'
import {By} from '@angular/platform-browser'
import {ActivatedRoute, convertToParamMap, provideRouter} from '@angular/router'
import {of} from 'rxjs'
import {afterEach, expect, it, vi} from 'vitest'
import {CourseService} from '../services/course.service'
import {LabworkService} from '../services/labwork.service'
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
        {id: 'c', label: 'C', course, semester: current, applications: 0, published: true, subscribable: true},
        {id: 'b', label: 'B', course, semester: current, applications: 2, subscribable: true}
    ]
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            {provide: UserContext, useValue: {canManageCourse: () => true, isAdmin: () => true}},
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
    const panels = fixture.debugElement.queryAll(By.directive(MatExpansionPanel))
    const [active, history]: HTMLElement[] = panels.map(el => el.nativeElement)
    const labels = Array.from(active.querySelectorAll('h3'), title => title.textContent)
    expect(panels.map(el => el.injector.get(MatExpansionPanel).expanded)).toEqual([true, false])
    expect(active.textContent).toContain('2 Praktika mit 2 Anmeldungen')
    expect(labels).toEqual(['B', 'C'])
    expect(Array.from(active.querySelectorAll('.lwm-state'), state => state.textContent)).toEqual(['Anmeldung offen'])
    expect(active.querySelectorAll('[aria-label$="bearbeiten"]')).toHaveLength(2)
    expect(Array.from(active.querySelectorAll('nav a'), link => link.textContent.trim()).slice(0, 5)).toEqual([
        'Planung',
        'Anmeldungen',
        'Gruppen',
        'Abnahmen',
        'Absolventen'
    ])

    panels[1].injector.get(MatExpansionPanel).open()
    await fixture.whenStable()
    expect(history.querySelector('mat-panel-description')?.textContent).not.toContain('Anmeldungen')
    expect(history.textContent).toContain('nicht verfügbar')
    expect(history.querySelector('.lwm-state')?.textContent).toBe('Nicht veröffentlicht')
})
