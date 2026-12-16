import {Injectable, inject} from '@angular/core'
import {Observable} from 'rxjs'
import {HttpService} from './http.service'
import {makePath} from '../utils/component.utils'
import {AssignmentEntry, AssignmentEntryProtocol} from '../models/assignment-plan.model'
import {UniqueEntity} from '../models/unique.entity.model'

@Injectable({
    providedIn: 'root'
})
export class AssignmentEntriesService {
    private readonly http = inject(HttpService)

    private readonly path = (course: string, labwork?: string) => makePath('assignmentEntries', course, labwork)

    getAll(courseId: string, labworkId: string): Observable<AssignmentEntry[]> {
        return this.http.getAll(this.path(courseId, labworkId))
    }

    update = (
        courseId: string,
        id: string,
        body: AssignmentEntryProtocol
    ): Observable<AssignmentEntry> => this.http.putById(this.path(courseId), id, body)

    create = (
        courseId: string,
        body: AssignmentEntryProtocol
    ): Observable<AssignmentEntry> => this.http.create(this.path(courseId), body)

    delete = (
        courseId: string,
        id: string
    ): Observable<UniqueEntity> => this.http.deleteById(this.path(courseId), id)

    takeover = (
        courseId: string,
        srcLabworkId: string,
        destLabworkId: string
    ): Observable<AssignmentEntry[]> => {
        const body = {srcLabwork: srcLabworkId, destLabwork: destLabworkId}
        return this.http.put(`${this.path(courseId)}/takeover`, body)
    }
}
