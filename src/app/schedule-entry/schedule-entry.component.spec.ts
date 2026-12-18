import {vi} from 'vitest'
import {ReportCardEntryTypeService} from '../services/report-card-entry-type.service'
import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap, provideRouter} from '@angular/router'
import {BehaviorSubject, of, Subject} from 'rxjs'
import {Time} from '../models/time.model'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ScheduleEntryService} from '../services/schedule-entry.service'
import {ScheduleEntryComponent} from './schedule-entry.component'

it('counts moved participants and sorts the roster, ignoring old route responses', async () => {
    const params = (sid: string) => convertToParamMap({cid: 'course', sid})
    const paramMap = new BehaviorSubject(params('first'))
    const delayed = new Subject<unknown>()
    const slot = {
        date: new Date(2026, 1, 15),
        start: Time.fromTimeString('09:30'),
        end: Time.fromTimeString('11:00'),
        room: {id: 'room', label: 'Raum'},
        labwork: {label: 'Labor'},
        group: {label: 'A'},
        supervisor: []
    }
    const participant = (lastname: string, moved: 'in' | 'out' | null) => ({
        entry: {
            student: {id: lastname, lastname, firstname: 'A'},
            entryTypes: [
                {id: lastname + '1', entryType: 'Bonus', int: 1},
                {id: lastname + '2', entryType: 'Testat'}
            ],
            assignmentIndex: 0,
            label: 'Test'
        },
        annotations: 0,
        moved
    })
    const update = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {currentUser: () => ({id: 'C'})}},
            {provide: ReportCardEntryTypeService, useValue: {update}},
            provideRouter([]),
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: ScheduleEntryService, useValue: {get: () => of(slot)}},
            {
                provide: ReportCardEntryService,
                useValue: {
                    fromScheduleEntry: (_: string, id: string) =>
                        id === 'first'
                            ? delayed
                            : of([participant('Z', 'in'), participant('B', 'out'), participant('C', null)])
                }
            }
        ]
    })
    const fixture = TestBed.createComponent(ScheduleEntryComponent)
    const component = fixture.componentInstance
    paramMap.next(params('second'))
    delayed.next([])
    delayed.complete()
    await fixture.whenStable()
    const rows = fixture.nativeElement.querySelectorAll('tr[mat-row]')
    expect(rows[0].querySelector('input')).toBeNull()
    expect(Array.from(rows, (row: Element) => row.querySelector('a')?.getAttribute('href'))).toEqual([
        '/students/B',
        '/students/C',
        '/students/Z'
    ])
    for (const [row, own] of [
        [rows[1], true],
        [rows[2], false]
    ] as const) {
        const bonus = row.querySelector('[data-label="Bonus"] input')
        const testat = row.querySelector('[data-label="Testat"] mat-button-toggle-group')
        expect(bonus.disabled).toBe(own)
        expect(bonus.getAttribute('aria-label')).toBe('Bonus')
        expect(testat.getAttribute('aria-label')).toBe('Testat')
        const buttons = row.querySelectorAll('mat-button-toggle button')
        expect(buttons).toHaveLength(3)
        for (const button of buttons) expect(button.disabled).toBe(own)
    }
    expect(update).not.toHaveBeenCalled()
    expect(component.view()?.rows.map(row => row.moved)).toEqual(['out', null, 'in'])
    expect(component.view()?.details).toContainEqual(['Teilnehmer', '2 Teilnehmer (1 hinzugefügt und 1 entfernt)'])
})
