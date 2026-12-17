import {Injectable, inject} from '@angular/core'
import {HttpService, nonAtomicParams} from './http.service'
import {Observable} from 'rxjs'
import {Annotation, AnnotationAtom} from '../models/annotation'
import {makePath} from '../utils/component.utils'
import {map} from 'rxjs/operators'
import {User} from '../models/user.model'
import {mapLastModified} from '../utils/http-utils'

interface AnnotationProtocol {
    reportCardEntry: string
    author: string
    message: string
}

interface AnnotationJSON extends AnnotationProtocol {
    lastModified: string
    id: string
}

export interface AnnotationAtomJSON extends Pick<AnnotationJSON, 'id' | 'message' | 'lastModified'> {
    author: User
}

@Injectable({
    providedIn: 'root'
})
export class AnnotationService {
    private readonly http = inject(HttpService)

    private readonly resource = 'annotations'

    create = (courseId: string, protocol: AnnotationProtocol): Observable<Annotation> =>
        this.http
            .create<AnnotationProtocol, AnnotationJSON>(makePath(this.resource, courseId), protocol, nonAtomicParams)
            .pipe(map(mapLastModified))

    update = (courseId: string, protocol: AnnotationProtocol, id: string): Observable<Annotation> =>
        this.http
            .putById<AnnotationProtocol, AnnotationJSON>(
                makePath(this.resource, courseId),
                id,
                protocol,
                nonAtomicParams
            )
            .pipe(map(mapLastModified))

    delete = (courseId: string, id: string): Observable<Annotation> =>
        this.http.deleteById<AnnotationJSON>(makePath(this.resource, courseId), id).pipe(map(mapLastModified))

    fromReportCardEntry = (courseId: string, reportCardEntry: string): Observable<AnnotationAtom[]> =>
        this.http
            .getAll<AnnotationAtomJSON>(`courses/${courseId}/reportCardEntries/${reportCardEntry}/${this.resource}`)
            .pipe(map(rows => rows.map(mapLastModified)))
}
