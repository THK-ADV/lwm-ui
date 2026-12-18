import {BreakpointObserver} from '@angular/cdk/layout'
import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {By} from '@angular/platform-browser'
import {MatDialog} from '@angular/material/dialog'
import {vi} from 'vitest'
import {Time} from '../models/time.model'
import {TimetableAtom} from '../models/timetable'
import {AuthorityService} from '../services/authority.service'
import {RoomService} from '../services/room.service'
import {TimetableEditComponent} from './timetable/edit/timetable-edit.component'
import {TimetableBlacklistsComponent} from './timetable-blacklists/timetable-blacklists.component'
import {BehaviorSubject, of, Subject} from 'rxjs'
import {UserRole} from '../models/role.model'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {BlacklistService} from '../services/blacklist.service'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {LabworkService} from '../services/labwork.service'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ScheduleEntryService} from '../services/schedule-entry.service'
import {TimetableService} from '../services/timetable.service'
import {LabworkChainComponent} from './labwork-chain.component'

function setup(role: UserRole, timetable?: TimetableAtom) {
    const update = vi.fn<TimetableService['update']>()
    const open = vi.fn().mockReturnValueOnce({afterClosed: () => of({kind: 'delete'})})
    const removeBlacklist = vi.fn<TimetableService['removeBlacklist']>()
    const params = new Subject<ReturnType<typeof convertToParamMap>>()
    const counts = new Subject<number>()
    const route = {paramMap: params}
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {canManageCourse: () => role === UserRole.admin}},
            {provide: ActivatedRoute, useValue: route},
            {
                provide: LabworkService,
                useValue: {get: (cid: string, id: string) => of({course: {id: cid}, id, semester: {label: 'WS'}})}
            },
            {provide: AssignmentEntriesService, useValue: {getAll: () => of([])}},
            {provide: TimetableService, useValue: {get: () => of(timetable ?? {id: 'tt'}), update, removeBlacklist}},
            {provide: MatDialog, useValue: {open}},
            {provide: AuthorityService, useValue: {getAuthoritiesForCourse: () => of([])}},
            {provide: RoomService, useValue: {getAll: () => of([])}},
            {provide: BlacklistService, useValue: {}},
            {provide: LabworkApplicationService, useValue: {count: () => of(0)}},
            {provide: ScheduleEntryService, useValue: {getAll: () => of([])}},
            {
                provide: ReportCardEntryService,
                useValue: {count: (_: string, id: string) => (id === 'first' ? counts : of(0))}
            }
        ]
    })
    if (!timetable) TestBed.overrideComponent(LabworkChainComponent, {set: {imports: [], template: ''}})
    const fixture = TestBed.createComponent(LabworkChainComponent)
    fixture.detectChanges()
    const navigate = (lid: string) => params.next(convertToParamMap({cid: 'course', lid}))
    navigate('first')
    return {chain: fixture.componentInstance, counts, navigate, fixture, update, open, removeBlacklist}
}

it('keeps the plan and the schedule read-only without manager permissions', () => {
    const {chain, counts} = setup(UserRole.employee)
    counts.next(0)
    expect(chain.planLocked()).toBe(true)
    expect(chain.hasPermission()).toBe(false)
})

it('shows the current step name below the icons only on phones', async () => {
    const media = new BehaviorSubject({matches: true})
    TestBed.configureTestingModule({providers: [{provide: BreakpointObserver, useValue: {observe: () => media}}]})
    const {fixture, chain} = setup(UserRole.admin, {
        id: 'tt',
        labwork: {id: 'first', course: 'course'},
        start: new Date(2026, 1, 2),
        entries: [],
        localBlacklist: []
    })
    await fixture.whenStable()
    chain.stepper().selectedIndex = 2
    await fixture.whenStable()
    const label = () => fixture.nativeElement.querySelector('[role="tabpanel"]:not([inert]) .step-label')
    expect(label().textContent).toContain('Schritt 3 von 6: Geblockte Tage')
    media.next({matches: false})
    await fixture.whenStable()
    expect(label()).toBeNull()
    expect(chain.stepper().selectedIndex).toBe(2)
})

it('locks the plan for a preview and ignores late responses for the previous labwork', () => {
    const {chain, counts, navigate} = setup(UserRole.admin)
    expect(chain.planLocked()).toBe(true)
    counts.next(0)
    expect(chain.planLocked()).toBe(false)
    expect(chain.isStepCompleted(chain.Step.groups)).toBe(false)
    // An empty step lets the user pass, but is not done.
    expect(chain.isStepCompleted(chain.Step.assignments)).toBe(true)
    expect(chain.isStepFilled(chain.Step.assignments)).toBe(false)
    expect(chain.isStepFilled(chain.Step.blacklists)).toBe(false)
    chain.schedulePreview.set({plan: {labwork: 'first', groups: [], entries: []}, conflicts: [], fitness: 0})
    expect(chain.planLocked()).toBe(true)
    expect(chain.isStepCompleted(chain.Step.groups)).toBe(true)
    expect(chain.isStepCompleted(chain.Step.schedule)).toBe(false)
    chain.assignmentEntries.set([{id: 'a', index: 0, label: 'A', duration: 1, types: []}])
    expect(chain.isStepFilled(chain.Step.assignments)).toBe(true)
    navigate('second')
    counts.next(5)
    expect(chain.reportCards()).toBe(0)
    expect(chain.schedulePreview()).toBeUndefined()
    expect(chain.planLocked()).toBe(false)
})

it('locks both timetable editors during a deletion and restores the saved calendar and date on failure', async () => {
    const start = new Date(2026, 1, 2)
    const entries = ['a', 'b'].map(id => ({
        room: {id, label: id},
        dayIndex: 1,
        supervisor: [],
        start: Time.fromTimeString('09:00'),
        end: Time.fromTimeString('10:00')
    }))
    const blocked = {id: 'day', label: 'Day', global: false, date: start, start: Time.startOfDay, end: Time.endOfDay}
    const timetable = {id: 'tt', labwork: {id: 'first', course: 'course'}, start, entries, localBlacklist: [blocked]}
    const {fixture, counts, update, open, removeBlacklist} = setup(UserRole.admin, timetable)
    counts.next(0)
    await fixture.whenStable()
    const editor = fixture.debugElement.query(By.directive(TimetableEditComponent)).injector.get(TimetableEditComponent)
    const blockedDays = fixture.debugElement
        .query(By.directive(TimetableBlacklistsComponent))
        .injector.get(TimetableBlacklistsComponent)
    const view = editor.timetableComponent()
    const deletion = new Subject<TimetableAtom>()
    const move = new Subject<TimetableAtom>()
    const date = new Subject<TimetableAtom>()
    update.mockReturnValueOnce(deletion).mockReturnValueOnce(move).mockReturnValueOnce(date)
    const moveEntry = () => editor.onTimeChange(0, new Date(2026, 1, 3, 11), new Date(2026, 1, 3, 12))
    editor.onEventClick(0)
    moveEntry()
    expect(update).toHaveBeenCalledTimes(1)
    await fixture.whenStable()
    expect(view.startDate.disabled).toBe(true)
    expect(view.calendarOptions().editable).toBe(false)
    expect(blockedDays.headerActions()).toEqual([])
    editor.onDateSelection(start, start)
    blockedDays.onCreate()
    expect(open).toHaveBeenCalledOnce()
    deletion.next({...timetable, entries: [entries[1]]})
    deletion.complete()
    await fixture.whenStable()
    const events = view.calendarOptions().events
    moveEntry()
    expect(update.mock.calls[1][2].entries).toMatchObject([{room: 'b', start: '11:00:00'}])
    move.error(new Error('offline'))
    await fixture.whenStable()
    expect(view.calendarOptions().events).not.toBe(events)
    expect(view.calendarOptions().events).toEqual(events)
    view.startDate.setValue(new Date(2026, 1, 9))
    expect(update.mock.calls[2][2].entries).toMatchObject([{room: 'b', start: '09:00:00'}])
    date.error(new Error('offline'))
    await fixture.whenStable()
    expect(view.startDate.value).toEqual(start)
    expect(view.startDate.enabled).toBe(true)
    expect(blockedDays.headerActions()).toHaveLength(1)

    const removal = new Subject<TimetableAtom>()
    removeBlacklist.mockReturnValueOnce(removal)
    open.mockReturnValueOnce({afterClosed: () => of(blocked.id)})
    blockedDays.onDelete(blocked)
    moveEntry()
    expect(update).toHaveBeenCalledTimes(3)
    const saved = {...timetable, entries: [entries[1]], localBlacklist: []}
    removal.next(saved)
    removal.complete()
    await fixture.whenStable()
    update.mockReturnValueOnce(of(saved))
    moveEntry()
    expect(update.mock.calls[3][2].localBlacklist).toEqual([])
})
