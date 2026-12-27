import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {makePath} from '../utils/component.utils'
import {ReportCardEntryType} from '../models/report-card-entry.model'
import {EntryType} from '../models/assignment-plan.model'

type ReportCardEntryTypeProtocol = Omit<ReportCardEntryType, 'id'>

@Injectable({
    providedIn: 'root'
})
export class ReportCardEntryTypeService {
    private readonly http = inject(HttpService)

    private readonly path = 'reportCardEntryTypes'

    update = (courseId: string, id: string, body: ReportCardEntryTypeProtocol): Observable<ReportCardEntryType> =>
        this.http.putById(makePath(this.path, courseId), id, body)

    updateMany = (
        courseId: string,
        labworkId: string,
        users: string[],
        assignmentEntry: string,
        entryType: EntryType,
        value: boolean | number
    ): Observable<number> =>
        this.http.put(makePath(this.path, courseId, labworkId), {
            users,
            assignmentEntry,
            entryType,
            ...(typeof value === 'number' ? {int: value} : {bool: value})
        })
}
