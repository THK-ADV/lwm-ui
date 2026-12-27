import Keycloak from 'keycloak-js'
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
import {AuthorityService} from '../services/authority.service'
import {HttpService} from '../services/http.service'
import {UserService} from '../services/user.service'
import {StudentSearchComponent} from './student-search.component'

interface Grant {
    user: {id: string}
    course: {id: string}
    role: {label: UserRole}
}

/** Signs in with the real permission rules. */
const signIn = (grants: () => Grant[]) => [
    {provide: Keycloak, useValue: {tokenParsed: {preferred_username: 'user'}}},
    {provide: UserService, useValue: {login: () => of(grants())}},
    {provide: AuthorityService, useValue: {getOwn: () => of(grants())}}
]

const slot = {date: '2026-03-30', start: '08:00', end: '10:00'}
const row = {
    ...slot,
    id: 'entry',
    room: {label: 'R0'},
    label: 'Praxis',
    assignmentIndex: 0,
    annotations: 0,
    entryTypes: [],
    reschedules: []
}

it('updates bonus and testat controls on a retained card when access changes', async () => {
    const grant = (id: string, course: string) => ({
        user: {id},
        course: {id: course},
        role: {label: UserRole.courseAssistant}
    })
    let authorities = [grant('student', 'course')]
    const update = vi.fn()
    const entryTypes = [
        {id: 'b', entryType: 'Bonus', int: 1},
        {id: 't', entryType: 'Testat'}
    ]
    const lab = {label: 'Lab', semester: {id: 'current'}, reportCardEntries: [{...row, entryTypes}]}
    const dashboard = {
        semester: 'current',
        user: {id: 'student', enrollment: 'Degree'},
        courses: [{id: 'course', labworks: [lab]}]
    }
    const getById = vi.fn(() => of(dashboard))
    TestBed.configureTestingModule({
        providers: [
            signIn(() => authorities),
            {provide: ActivatedRoute, useValue: {paramMap: of(convertToParamMap({sid: 'student'}))}},
            {provide: HttpService, useValue: {getById}},
            {provide: ReportCardEntryTypeService, useValue: {update}}
        ]
    })
    const context = TestBed.inject(UserContext)
    let navigation = 0
    context.load(navigation).subscribe()
    const fixture = TestBed.createComponent(StudentSearchComponent)
    await fixture.whenStable()
    const table = fixture.nativeElement.querySelector('lwm-report-card-table')
    for (const [id, course, disabled] of [
        ['student', 'course', true],
        ['grader', 'course', false],
        ['grader', 'other', true]
    ] as const) {
        authorities = [grant(id, course)]
        context.load(++navigation).subscribe()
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
    const move = (day: number) => ({
        ...slot,
        lastModified: `2026-03-0${day}`,
        room: {label: 'R' + day}
    })
    const rows = [{...row, reschedules: [move(1), move(2)]}]
    const labworks = ['current', 'past'].map(id => ({
        label: id,
        semester: {id, abbreviation: id},
        reportCardEntries: rows
    }))
    const user = {id: 'student', campusId: 'sid', lastname: 'L', firstname: 'F', email: 'mail', enrollment: 'Degree'}
    const dashboard = {semester: 'current', user, courses: [{id: 'course', abbreviation: 'C', labworks}]}
    const open = vi.fn((..._: unknown[]) => ({afterClosed: () => of(1)}))
    const route = {
        paramMap: of(convertToParamMap({sid: 'student'}))
    }
    TestBed.configureTestingModule({
        providers: [
            signIn(() => [
                {role: {label: UserRole.courseAssistant}, course: {id: 'course'}, user: {id: 'grader'}},
                {role: {label: UserRole.courseManager}, course: {id: 'other'}, user: {id: 'grader'}}
            ]),
            {provide: ActivatedRoute, useValue: route},
            {provide: HttpService, useValue: {getById: () => of(dashboard)}},
            {provide: MatDialog, useValue: {open}}
        ]
    })
    TestBed.inject(UserContext).load(0).subscribe()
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
                  user: {campusId: sid, enrollment: 'Degree ' + sid},
                  semester: 'current',
                  courses: [{id: 'course', labworks: [{semester: {id: 'current'}, reportCardEntries: []}]}]
              })
    )
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {canViewLabwork: () => false, canAccessCourse: () => false}},
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: HttpService, useValue: {getById}}
        ]
    })
    const fixture = TestBed.createComponent(StudentSearchComponent)
    const root = fixture.nativeElement
    const navigate = async (sid: string, text: string) => {
        paramMap.next(convertToParamMap({sid}))
        await vi.waitFor(() => expect(root.textContent).toContain(text))
    }
    await fixture.whenStable()
    await navigate('a', 'Degree a')
    expect(root.querySelector('lwm-report-card-table')).toBeTruthy()
    await navigate('b', 'Notenhefte werden geladen')
    expect(root.querySelector('lwm-report-card-table')).toBeNull()
    expect(root.textContent).not.toContain('Degree a')
    pending.error(new Error('offline'))
    await fixture.whenStable()
    expect(root.textContent).toContain('Notenhefte konnten nicht geladen werden')
    await navigate('c', 'Degree c')
    expect(getById).toHaveBeenCalledTimes(3)
})
