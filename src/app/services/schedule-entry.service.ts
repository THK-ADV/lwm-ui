import {Injectable, inject} from '@angular/core'
import {atomicParams, HttpService} from './http.service'
import {Observable} from 'rxjs'
import {map} from 'rxjs/operators'
import {mapTimeRange} from '../utils/http-utils'
import {ScheduleEntryAtom, ScheduleEntryAtomJSON} from '../models/schedule-entry.model'
import {makePath} from '../utils/component.utils'
import {TimeRange, TimeRangeJSON} from '../models/time.model'
import {Group} from '../models/group.model'
import {applyFilter, ParamFilter} from './http.filter'
import {GroupStrategy} from '../labwork-chain/group/preview/group-preview-view-model'

export interface SchedulePreview<Schedule = ScheduleGen> {
    schedule: Schedule
    conflicts: Conflict[]
    'conflict value': number
    fitness: number
}

export interface ScheduleGen {
    labwork: string
    entries: ScheduleEntryGen[]
}

export interface ScheduleGenProtocol {
    labwork: string
    entries: ScheduleEntryGenProtocol[]
}

export interface ScheduleEntryGen extends TimeRange {
    room: string
    supervisor: string[]
    group: Group
}

export interface ScheduleEntryGenProtocol extends TimeRangeJSON {
    room: string
    supervisor: string[]
    group: Group
}

export interface Conflict {
    entry: ScheduleEntryGenProtocol
    members: string[]
    group: Group
}

@Injectable({
    providedIn: 'root'
})
export class ScheduleEntryService {
    private readonly http = inject(HttpService)

    private readonly path = (course: string, labwork?: string) => makePath('scheduleEntries', course, labwork)

    getAllWithFilter = (
        courseId: string,
        labworkId: string
    ): Observable<ScheduleEntryAtom[]> => this.http
        .getAll<ScheduleEntryAtomJSON>(this.path(courseId, labworkId), atomicParams)
        .pipe(map(rows => rows.map(mapTimeRange)))

    get = (
        courseId: string,
        id: string
    ): Observable<ScheduleEntryAtom> => this.http
        .getById<ScheduleEntryAtomJSON>(this.path(courseId), id, atomicParams)
        .pipe(map(mapTimeRange))

    preview = (
        courseId: string,
        labworkId: string,
        strategy: GroupStrategy,
        considerSemesterIndex: boolean
    ): Observable<SchedulePreview> => this.http
        .get<SchedulePreview<ScheduleGenProtocol>>(
            makePath('scheduleEntries/preview', courseId, labworkId),
            applyFilter(this.groupStrategy(strategy).concat({
                attribute: 'considerSemesterIndex',
                value: String(considerSemesterIndex)
            }))
        ).pipe(map(preview => ({
            ...preview,
            schedule: {...preview.schedule, entries: preview.schedule.entries.map(mapTimeRange)}
        })))

    create = (
        courseId: string,
        protocol: ScheduleGenProtocol
    ): Observable<ScheduleEntryAtom[]> => this.http
        .create<ScheduleGenProtocol, ScheduleEntryAtomJSON[]>(this.path(courseId), protocol, atomicParams)
        .pipe(map(rows => rows.map(mapTimeRange)))

    delete = (
        courseId: string,
        labworkId: string
    ): Observable<unknown> => this.http
        .delete(this.path(courseId, labworkId))

    private groupStrategy = (strategy: GroupStrategy): ParamFilter[] => {
        switch (strategy.kind) {
            case 'min-max':
                return [
                    {attribute: 'min', value: strategy.min.toString()},
                    {attribute: 'max', value: strategy.max.toString()}
                ]
            case 'count':
                return [
                    {attribute: 'count', value: strategy.count.toString()}
                ]
        }
    }
}
