import {signal} from '@angular/core'
import {ReportCardEntryTypeService} from '../services/report-card-entry-type.service'
import {UserContext} from '../security/user-context'
import {By} from '@angular/platform-browser'
import {ReportCardTableComponent} from '../report-card-table/report-card-table.component'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {UserRole} from '../models/role.model'
import {HttpService} from '../services/http.service'
import {StudentSearchComponent} from './student-search.component'

it('updates bonus and testat controls on a retained card when access changes', async () => {
    const grant = (id: string, course: string) => ({
        user: {id},
        course: {id: course},
        role: {label: UserRole.courseAssistant}
    })
    const authorities = signal([grant('student', 'course')])
    const update = vi.fn()
    const row = {
        date: '2026-03-30',
        start: '08:00',
        end: '10:00',
        room: {label: 'R0'},
        label: 'Praxis',
        id: 'entry',
        assignmentIndex: 0,
        annotations: 0,
        reschedules: [],
        entryTypes: [
            {id: 'b', entryType: 'Bonus', int: 1},
            {id: 't', entryType: 'Testat'}
        ]
    }
    const lab = {label: 'Lab', semester: {id: 'current'}, reportCardEntries: [row]}
    const dashboard = {
        semester: 'current',
        user: {id: 'student', enrollment: 'Degree'},
        courses: [{id: 'course', labworks: [lab]}]
    }
    const getById = vi.fn(() => of(dashboard))
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {authorities}},
            {provide: ActivatedRoute, useValue: {paramMap: of(convertToParamMap({sid: 'student'}))}},
            {provide: HttpService, useValue: {getById}},
            {provide: ReportCardEntryTypeService, useValue: {update}}
        ]
    })
    const fixture = TestBed.createComponent(StudentSearchComponent)
    await fixture.whenStable()
    const table = fixture.nativeElement.querySelector('lwm-report-card-table')
    for (const [id, course, disabled] of [
        ['student', 'course', true],
        ['grader', 'course', false],
        ['grader', 'other', true]
    ] as const) {
        authorities.set([grant(id, course)])
        await fixture.whenStable()
        expect(fixture.nativeElement.querySelector('lwm-report-card-table')).toBe(table)
        expect(table.querySelector('input').disabled).toBe(disabled)
        const buttons = fixture.nativeElement.querySelectorAll('mat-button-toggle button')
        expect(buttons).toHaveLength(3)
        for (const button of buttons) expect(button.disabled).toBe(disabled)
    }
    expect(getById).toHaveBeenCalledOnce()
    expect(update).not.toHaveBeenCalled()
})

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
                useValue: {
                    authorities: () => [
                        {role: {label: UserRole.courseAssistant}, course: {id: 'course'}, user: {id: 'grader'}},
                        {role: {label: UserRole.courseManager}, course: {id: 'other'}, user: {id: 'grader'}}
                    ]
                }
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
    const table = fixture.debugElement
        .query(By.directive(ReportCardTableComponent))
        .injector.get(ReportCardTableComponent)
    expect(table.canApprove()).toBe(true)
    expect(table.canReschedule()).toBe(false)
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
        data: [{id: 'entry', student: user, labwork: {course: 'course', semester: 'past'}}, {id: 'grader'}]
    })
    await fixture.whenStable()
    previous.click()
    await fixture.whenStable()
    previous.click()
    await fixture.whenStable()
    expect(root.querySelectorAll('table')[1].querySelector('[aria-label="Annotationen öffnen (1)"]')).toBeTruthy()
})

it('removes the previous report cards while loading and recovers on the next student after an error', async () => {
    const paramMap = new Subject<ReturnType<typeof convertToParamMap>>()
    const pending = new Subject()
    const getById = vi.fn((_: string, sid: string) =>
        sid === 'b'
            ? pending
            : of({
                  user: {systemId: sid, enrollment: 'Degree ' + sid},
                  semester: 'current',
                  courses: [{id: 'course', labworks: [{semester: {id: 'current'}, reportCardEntries: []}]}]
              })
    )
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {authorities: () => []}},
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: HttpService, useValue: {getById}}
        ]
    })
    const fixture = TestBed.createComponent(StudentSearchComponent)
    const root = fixture.nativeElement
    const navigate = async (sid: string) => {
        paramMap.next(convertToParamMap({sid}))
        await fixture.whenStable()
    }
    await fixture.whenStable()
    await navigate('a')
    expect(root.querySelector('lwm-report-card-table')).toBeTruthy()
    await navigate('b')
    expect(root.querySelector('lwm-report-card-table')).toBeNull()
    expect(root.textContent).not.toContain('Degree a')
    expect(root.textContent).toContain('Notenhefte werden geladen')
    pending.error(new Error('offline'))
    await fixture.whenStable()
    expect(root.textContent).toContain('Notenhefte konnten nicht geladen werden')
    await navigate('c')
    expect(root.textContent).toContain('Degree c')
    expect(getById).toHaveBeenCalledTimes(3)
})
