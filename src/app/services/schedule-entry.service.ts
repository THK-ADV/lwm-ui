import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {map} from 'rxjs/operators'
import {mapTimeRange} from '../utils/http-utils'
import {makePath} from '../utils/component.utils'
import {TimeRange, TimeRangeJSON} from '../models/time.model'
import {Room} from '../models/room.model'
import {User} from '../models/user.model'
import {applyFilter, ParamFilter} from './http.filter'
import {GroupStrategy} from '../models/group-strategy.model'

/** A group without its members. */
export interface GroupSummary {
    id: string
    label: string
    size: number
}

interface LabworkScheduleEntryJSON extends TimeRangeJSON {
    id: string
    room: Pick<Room, 'id' | 'label'>
    supervisor: User[]
    group: GroupSummary
}

/** A schedule entry of a labwork the page already knows. */
export type LabworkScheduleEntry = Omit<LabworkScheduleEntryJSON, keyof TimeRangeJSON> & TimeRange

interface AppointmentJSON extends TimeRangeJSON {
    id: string
    room: Pick<Room, 'id' | 'label'>
    supervisor: User[]
    group: {label: string}
    labwork: {label: string}
}

/** A single appointment with all it takes to describe it. */
export type Appointment = Omit<AppointmentJSON, keyof TimeRangeJSON> & TimeRange

interface PlannedEntry extends TimeRangeJSON {
    room: string
    supervisor: string[]
    group: string
}

/** The groups and appointments of a preview. Creating the schedule sends it back unchanged. */
export interface SchedulePlan {
    labwork: string
    groups: {id: string; label: string; members: string[]}[]
    entries: PlannedEntry[]
}

interface Conflict extends TimeRangeJSON {
    group: string
    members: string[]
}

export interface SchedulePreview {
    plan: SchedulePlan
    conflicts: Conflict[]
    fitness: number
}

@Injectable({
    providedIn: 'root'
})
export class ScheduleEntryService {
    private readonly http = inject(HttpService)

    private readonly path = (course: string, labwork?: string) => makePath('scheduleEntries', course, labwork)

    getAll = (courseId: string, labworkId: string): Observable<LabworkScheduleEntry[]> =>
        this.http
            .getAll<LabworkScheduleEntryJSON>(this.path(courseId, labworkId))
            .pipe(map(rows => rows.map(mapTimeRange)))

    get = (courseId: string, id: string): Observable<Appointment> =>
        this.http.getById<AppointmentJSON>(this.path(courseId), id).pipe(map(mapTimeRange))

    preview = (
        courseId: string,
        labworkId: string,
        strategy: GroupStrategy,
        considerSemesterIndex: boolean
    ): Observable<SchedulePreview> =>
        this.http.get(
            makePath('scheduleEntries/preview', courseId, labworkId),
            applyFilter(
                this.groupStrategy(strategy).concat({
                    attribute: 'considerSemesterIndex',
                    value: String(considerSemesterIndex)
                })
            )
        )

    create = (courseId: string, plan: SchedulePlan): Observable<LabworkScheduleEntry[]> =>
        this.http
            .create<SchedulePlan, LabworkScheduleEntryJSON[]>(this.path(courseId), plan)
            .pipe(map(rows => rows.map(mapTimeRange)))

    delete = (courseId: string, labworkId: string, includeReportCards: boolean): Observable<{deleted: number}> =>
        this.http.delete(`${this.path(courseId, labworkId)}?includeReportCards=${includeReportCards}`)

    private groupStrategy = (strategy: GroupStrategy): ParamFilter[] => {
        switch (strategy.kind) {
            case 'min-max':
                return [
                    {attribute: 'min', value: strategy.min.toString()},
                    {attribute: 'max', value: strategy.max.toString()}
                ]
            case 'count':
                return [{attribute: 'count', value: strategy.count.toString()}]
        }
    }
}
