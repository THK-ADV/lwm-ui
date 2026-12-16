import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap, Router} from '@angular/router'
import {BehaviorSubject, of, Subject} from 'rxjs'
import {Time} from '../models/time.model'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ScheduleEntryService} from '../services/schedule-entry.service'
import {ScheduleEntryComponent} from './schedule-entry.component'

it('counts moved participants and sorts the roster, ignoring old route responses', () => {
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
        entry: {student: {lastname, firstname: 'A'}, entryTypes: [], assignmentIndex: 0, label: 'Test'},
        annotations: 0,
        moved
    })
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: Router, useValue: {}},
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
    const component = TestBed.createComponent(ScheduleEntryComponent).componentInstance
    paramMap.next(params('second'))
    delayed.next([])
    delayed.complete()
    expect(component.view()?.rows.map(row => row.moved)).toEqual(['out', null, 'in'])
    expect(component.view()?.details).toContainEqual(['Teilnehmer', '2 Teilnehmer (1 hinzugefügt und 1 entfernt)'])
})
