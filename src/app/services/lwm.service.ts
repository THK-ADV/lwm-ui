import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {TimeRange} from '../models/time.model'
import {Observable} from 'rxjs'
import {makePath} from '../utils/component.utils'
import {ReportCardEntryType} from '../models/report-card-entry.model'

export interface ReportCardEntry extends TimeRange {
    student: string
    labwork: string
    label: string
    room: string
    entryTypes: ReportCardEntryType[]
    assignmentIndex: number
    rescheduled?: string
    retry?: string
    id: string
}

/** The number of report card entries which were created, deleted or moved with the membership. */
export interface GroupChangeResult {
    reportCardEntries: number
}

export interface GroupChangeRequest {
    labwork: string
    student: string
    group: string
}

export interface GroupMovingRequest {
    labwork: string
    student: string
    srcGroup: string
    destGroup: string
}

export type ExplicitEvaluationKind = 'fastForward' | 'fire'

export interface ExplicitEvaluationRequest {
    labwork: string
    student: string
    group: string
    kind: ExplicitEvaluationKind
}

@Injectable({
    providedIn: 'root'
})
export class LwmService {
    private readonly http = inject(HttpService)

    insertStudentIntoGroup = (
        courseId: string,
        request: GroupChangeRequest
    ): Observable<GroupChangeResult> => this.http
        .put(makePath('insertIntoGroup', courseId), request)

    removeStudentFromGroup = (
        courseId: string,
        request: GroupChangeRequest
    ): Observable<GroupChangeResult> => this.http
        .put(makePath('removeFromGroup', courseId), request)

    moveStudentToGroup = (
        courseId: string,
        request: GroupMovingRequest
    ): Observable<GroupChangeResult> => this.http
        .put(makePath('moveToGroup', courseId), request)

    evaluateExplicit = (
        courseId: string,
        request: ExplicitEvaluationRequest
    ): Observable<unknown> => this.http
        .put(makePath('evaluateExplicit', courseId), request)
}
