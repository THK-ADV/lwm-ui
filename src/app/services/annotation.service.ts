import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {AnnotationAtom} from '../models/annotation'
import {makePath} from '../utils/component.utils'
import {map} from 'rxjs/operators'
import {mapLastModified} from '../utils/http-utils'

interface AnnotationProtocol {
    reportCardEntry: string
    author: string
    message: string
}

export type AnnotationAtomJSON = Omit<AnnotationAtom, 'lastModified'> & {lastModified: string}

@Injectable({
    providedIn: 'root'
})
export class AnnotationService {
    private readonly http = inject(HttpService)

    private readonly resource = 'annotations'

    create = (courseId: string, protocol: AnnotationProtocol): Observable<unknown> =>
        this.http.create(makePath(this.resource, courseId), protocol)

    update = (courseId: string, protocol: AnnotationProtocol, id: string): Observable<unknown> =>
        this.http.putById(makePath(this.resource, courseId), id, protocol)

    delete = (courseId: string, id: string): Observable<unknown> =>
        this.http.deleteById(makePath(this.resource, courseId), id)

    fromReportCardEntry = (courseId: string, reportCardEntry: string): Observable<AnnotationAtom[]> =>
        this.http
            .getAll<AnnotationAtomJSON>(`courses/${courseId}/reportCardEntries/${reportCardEntry}/${this.resource}`)
            .pipe(map(rows => rows.map(mapLastModified)))
}
