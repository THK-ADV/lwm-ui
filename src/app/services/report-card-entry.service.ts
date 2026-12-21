import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {map} from 'rxjs/operators'
import {GradableEntry, ReportCardEntry, ReportCardEntryJSON} from '../models/report-card-entry.model'
import {makePath} from '../utils/component.utils'
import {mapLastModified, mapReportCardRescheduledAtomJSON, mapTimeRange} from '../utils/http-utils'
import {TimeRange, TimeRangeJSON} from '../models/time.model'
import {Room} from '../models/room.model'
import {User} from '../models/user.model'
import {AnnotationAtom} from '../models/annotation'
import {AnnotationAtomJSON} from './annotation.service'
import {ReportCardRescheduledAtom, ReportCardRescheduledAtomJSON} from '../models/report-card-rescheduled.model'

interface RescheduleCandidateJSON extends TimeRangeJSON {
    room: Pick<Room, 'id' | 'label'>
    members: number
}

export type RescheduleCandidate = Omit<RescheduleCandidateJSON, keyof TimeRangeJSON> & TimeRange

/** Someone who takes part in an appointment, or did before being moved. */
export interface AppointmentParticipant {
    entry: GradableEntry & {
        id: string
        label: string
        assignmentIndex: number
        student: User
    }
    /** How many annotations the whole report card has. */
    annotations: number
    moved: 'in' | 'out' | null
}

interface OwnReportCardEntryJSON {
    entry: ReportCardEntryJSON & {labwork: {label: string}}
    reschedules: ReportCardRescheduledAtomJSON[]
    annotations: AnnotationAtomJSON[]
}

/** An entry of one's own report card. */
export interface OwnReportCardEntry {
    entry: ReportCardEntry & {labwork: {label: string}}
    reschedules: ReportCardRescheduledAtom[]
    annotations: AnnotationAtom[]
}

/** How many of the students with an assignment attended it and passed it. */
export interface AssignmentStatistics {
    index: number
    total: number
    attended: number
    certified: number
}

export interface CourseStatistics {
    course: string
    semester: string
    labworks: {label: string; assignments: AssignmentStatistics[]}[]
}

@Injectable({
    providedIn: 'root'
})
export class ReportCardEntryService {
    private readonly http = inject(HttpService)

    private readonly path = 'reportCardEntries'

    count = (courseId: string, labworkId: string): Observable<number> =>
        this.http.get(makePath(`${this.path}/count`, courseId, labworkId))

    delete = (courseId: string, labworkId: string): Observable<unknown> =>
        this.http.delete(makePath(this.path, courseId, labworkId))

    /** Returns the number of students who got a report card. */
    create = (courseId: string, labworkId: string): Observable<number> =>
        this.http.create(makePath(this.path, courseId, labworkId), {})

    students = (courseId: string, labworkId: string): Observable<Pick<User, 'id' | 'campusId'>[]> =>
        this.http.getAll(makePath(`${this.path}/students`, courseId, labworkId))

    statistics = (courseId: string, semesterId: string): Observable<CourseStatistics> =>
        this.http.get(`courses/${courseId}/semesters/${semesterId}/${this.path}/statistics`)

    fromScheduleEntry = (courseId: string, scheduleEntryId: string): Observable<AppointmentParticipant[]> =>
        this.http.getAll(`${makePath(this.path, courseId)}/scheduleEntry/${scheduleEntryId}`)

    own = (labworkId: string): Observable<OwnReportCardEntry[]> =>
        this.http.getAll<OwnReportCardEntryJSON>(`labworks/${labworkId}/reportCard`).pipe(
            map(rows =>
                rows.map(({entry, reschedules, annotations}) => ({
                    entry: mapTimeRange(entry),
                    reschedules: reschedules.map(mapReportCardRescheduledAtomJSON),
                    annotations: annotations.map(mapLastModified)
                }))
            )
        )

    rescheduleCandidates = (courseId: string, semesterId: string): Observable<RescheduleCandidate[]> =>
        this.http
            .getAll<RescheduleCandidateJSON>(`courses/${courseId}/rescheduleCandidates/semesters/${semesterId}`)
            .pipe(map(xs => xs.map(mapTimeRange)))

    download = (courseId: string, labworkId: string): Observable<Blob> =>
        this.http.downloadXlsSheet(makePath(this.path, courseId, labworkId) + '/sheet')
}
