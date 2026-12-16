import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {UserRole} from '../models/role.model'
import {HttpService} from '../services/http.service'
import {StudentSearchComponent} from './student-search.component'

it('lazily renders report cards and keeps local changes when a panel reopens', async () => {
    const slot = {date: '2026-03-30', start: '08:00', end: '10:00'}
    const move = (day: number) => ({
        ...slot,
        lastModified: `2026-03-0${day}`,
        room: {label: 'R' + day}
    })
    const rows = [
        {
            ...slot,
            id: 'entry',
            room: {label: 'R0'},
            label: 'Praxis',
            assignmentIndex: 0,
            entryTypes: [],
            annotations: 0,
            reschedules: [move(1), move(2)]
        }
    ]
    const labworks = ['current', 'past'].map(id => ({
        label: id,
        semester: {id, abbreviation: id},
        reportCardEntries: rows
    }))
    const user = {id: 'student', systemId: 'sid', lastname: 'L', firstname: 'F', email: 'mail', enrollment: 'Degree'}
    const dashboard = {semester: 'current', user, courses: [{id: 'course', abbreviation: 'C', labworks}]}
    const open = vi.fn((..._: unknown[]) => ({afterClosed: () => of(1)}))
    const route = {
        paramMap: of(convertToParamMap({sid: 'student'}))
    }
    TestBed.configureTestingModule({
        providers: [
            {
                provide: UserContext,
                useValue: {authorities: () => [{role: {label: UserRole.courseAssistant}, user: {}}]}
            },
            {provide: ActivatedRoute, useValue: route},
            {provide: HttpService, useValue: {getById: () => of(dashboard)}},
            {provide: MatDialog, useValue: {open}}
        ]
    })
    const fixture = TestBed.createComponent(StudentSearchComponent)
    await fixture.whenStable()
    const root = fixture.nativeElement
    expect(root.querySelectorAll('table')).toHaveLength(1)
    const previous = root.querySelectorAll('mat-expansion-panel-header')[1]
    previous.click()
    await fixture.whenStable()
    const tables = root.querySelectorAll('table')
    expect(tables).toHaveLength(2)
    const room = tables[1].querySelector('td.mat-column-room-label')
    expect(room.textContent.replace(/\s/g, '')).toBe('R0R1R2')
    expect(room.querySelectorAll('del')).toHaveLength(2)
    const actions = tables[1].querySelectorAll('button')
    expect(actions).toHaveLength(1)
    actions[0].click()
    expect(open.mock.calls[0][1]).toMatchObject({
        data: [{id: 'entry', student: user, labwork: {course: 'course', semester: 'past'}}, {}]
    })
    await fixture.whenStable()
    previous.click()
    await fixture.whenStable()
    previous.click()
    await fixture.whenStable()
    expect(root.querySelectorAll('table')[1].querySelector('[aria-label="Annotationen öffnen (1)"]')).toBeTruthy()
})
