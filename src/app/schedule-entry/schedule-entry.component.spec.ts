import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap, Router} from '@angular/router'
import {BehaviorSubject, of, Subject} from 'rxjs'
import {Time} from '../models/time.model'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ScheduleEntryService} from '../services/schedule-entry.service'
import {ScheduleEntryComponent} from './schedule-entry.component'

it('uses the latest move for both the participant count and the sorted roster, ignoring old route responses', () => {
    const params = (sid: string) => convertToParamMap({cid: 'course', sid})
    const paramMap = new BehaviorSubject(params('first'))
    const delayed = new Subject<unknown>()
    const slot = {
        date: new Date(2026, 1, 15), start: Time.fromTimeString('09:30'), end: Time.fromTimeString('11:00'),
        room: {id: 'room', label: 'Raum'}, labwork: {label: 'Labor'}, group: {label: 'A'}, supervisor: []
    }
    const movedIn = {...slot, lastModified: new Date(2)}
    const movedOut = {...slot, room: {id: 'other'}, lastModified: new Date(1)}
    const card = (lastname: string) => ({student: {lastname, firstname: 'A'}, entryTypes: [], assignmentIndex: 0, label: 'Test'})
    TestBed.configureTestingModule({providers: [
        {provide: ActivatedRoute, useValue: {paramMap}},
        {provide: Router, useValue: {}},
        {provide: ScheduleEntryService, useValue: {get: () => of(slot)}},
        {provide: ReportCardEntryService, useValue: {fromScheduleEntry: (_: string, id: string) =>
            id === 'first' ? delayed : of([[card('Z'), 0, [movedIn, movedOut]], [card('B'), 1, [movedOut]], [card('C'), 0, []]])}}
    ]})
    const component = TestBed.createComponent(ScheduleEntryComponent).componentInstance
    paramMap.next(params('second'))
    delayed.next([])
    delayed.complete()
    expect(component.view()?.rows.map(row => row.moved)).toEqual(['out', undefined, 'in'])
    expect(component.view()?.details).toContainEqual(['Teilnehmer', '2 Teilnehmer (1 hinzugefügt und 1 entfernt)'])
})
