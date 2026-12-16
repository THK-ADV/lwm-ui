import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {of, Subject} from 'rxjs'
import {UserRole} from '../models/role.model'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {BlacklistService} from '../services/blacklist.service'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {LabworkService} from '../services/labwork.service'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ScheduleEntryService} from '../services/schedule-entry.service'
import {TimetableService} from '../services/timetable.service'
import {LabworkChainComponent} from './labwork-chain.component'

function setup(role: UserRole) {
    const params = new Subject<ReturnType<typeof convertToParamMap>>()
    const counts = new Subject<number>()
    const route = {paramMap: params}
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {canManageCourse: () => role === UserRole.admin}},
            {provide: ActivatedRoute, useValue: route},
            {provide: LabworkService, useValue: {get: (cid: string, id: string) => of({course: {id: cid}, id})}},
            {provide: AssignmentEntriesService, useValue: {getAll: () => of([])}},
            {provide: TimetableService, useValue: {get: () => of({id: 'tt'})}},
            {provide: BlacklistService, useValue: {}},
            {provide: LabworkApplicationService, useValue: {count: () => of(1)}},
            {provide: ScheduleEntryService, useValue: {getAll: () => of([])}},
            {
                provide: ReportCardEntryService,
                useValue: {count: (_: string, id: string) => (id === 'first' ? counts : of(0))}
            }
        ]
    }).overrideComponent(LabworkChainComponent, {set: {imports: [], template: ''}})
    const fixture = TestBed.createComponent(LabworkChainComponent)
    fixture.detectChanges()
    const navigate = (lid: string) => params.next(convertToParamMap({cid: 'course', lid}))
    navigate('first')
    return {chain: fixture.componentInstance, counts, navigate}
}

it('keeps the plan and the schedule read-only without manager permissions', () => {
    const {chain, counts} = setup(UserRole.employee)
    counts.next(0)
    expect(chain.planLocked()).toBe(true)
    expect(chain.hasPermission()).toBe(false)
})

it('locks the plan for a preview and ignores late responses for the previous labwork', () => {
    const {chain, counts, navigate} = setup(UserRole.admin)
    expect(chain.planLocked()).toBe(true)
    counts.next(0)
    expect(chain.planLocked()).toBe(false)
    expect(chain.isStepCompleted(chain.Step.groups)).toBe(false)
    chain.schedulePreview.set({plan: {labwork: 'first', groups: [], entries: []}, conflicts: [], fitness: 0})
    expect(chain.planLocked()).toBe(true)
    expect(chain.isStepCompleted(chain.Step.groups)).toBe(true)
    expect(chain.isStepCompleted(chain.Step.schedule)).toBe(false)
    navigate('second')
    counts.next(5)
    expect(chain.reportCards()).toBe(0)
    expect(chain.schedulePreview()).toBeUndefined()
    expect(chain.planLocked()).toBe(false)
})
