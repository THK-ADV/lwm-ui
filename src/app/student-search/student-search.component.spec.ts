import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {of} from 'rxjs'
import {UserRole} from '../models/role.model'
import {HttpService} from '../services/http.service'
import {StudentSearchComponent} from './student-search.component'

it('lazily renders report cards and keeps local changes when a panel reopens', async () => {
    const slot = {date: '2026-03-30', start: '08:00', end: '10:00'}
    const move = (day: number) => ({
        ...slot, lastModified: `2026-03-0${day}`, room: {label: 'R' + day}
    })
    const rows = [{
        reportCardEntry: {...slot, room: {label: 'R0'}, label: 'Praxis', assignmentIndex: 0, entryTypes: []},
        annotations: [],
        reschedules: [move(2), move(1)]
    }]
    const semester = {id: 'current'}
    const labworks = [semester, {id: 'past'}].map(s => ({
        labwork: {semester: s, label: s.id}, reportCardEntries: rows
    }))
    const dashboard = {semester, user: {enrollment: {}}, courses: [{course: {}, labworks}]}
    const route = {
        paramMap: of(convertToParamMap({sid: 'student'}))
    }
    TestBed.configureTestingModule({providers: [
        {provide: UserContext, useValue: {authorities: () => [{role: {label: UserRole.courseAssistant}, user: {}}]}},
        {provide: ActivatedRoute, useValue: route},
        {provide: HttpService, useValue: {getById: () => of(dashboard)}},
        {provide: MatDialog, useValue: {open: () => ({afterClosed: () => of(1)})}}
    ]})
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
    await fixture.whenStable()
    previous.click()
    await fixture.whenStable()
    previous.click()
    await fixture.whenStable()
    expect(root.querySelectorAll('table')[1].querySelector('[aria-label="Annotationen öffnen (1)"]')).toBeTruthy()
})
