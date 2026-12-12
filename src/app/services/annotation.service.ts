import {Injectable, inject} from '@angular/core'
import {atomicParams, HttpService, nonAtomicParams} from './http.service'
import {Observable} from 'rxjs'
import {Annotation, AnnotationAtom} from '../models/annotation'
import {makePath} from '../utils/component.utils'
import {applyFilter, ParamFilter} from './http.filter'
import {map} from 'rxjs/operators'
import {User} from '../models/user.model'
import {mapLastModified} from '../utils/http-utils'

interface AnnotationProtocol {
    reportCardEntry: string
    author: string
    message: string
}

interface AnnotationFilter extends ParamFilter {
    attribute: 'labwork' | 'course' | 'student' | 'author' | 'reportCardEntry'
    value: string
}

interface AnnotationJSON extends AnnotationProtocol {
    lastModified: string
    id: string
}

export interface AnnotationAtomJSON extends Omit<AnnotationJSON, 'author'> {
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
            .putById<AnnotationProtocol, AnnotationJSON>(makePath(this.resource, courseId), id, protocol, atomicParams)
            .pipe(map(mapLastModified))

    delete = (courseId: string, id: string): Observable<Annotation> =>
        this.http
            .deleteById<AnnotationJSON>(makePath(this.resource, courseId), id)
            .pipe(map(mapLastModified))

    getAll = (courseId: string, ...filter: AnnotationFilter[]): Observable<AnnotationAtom[]> =>
        this.http
            .getAll<AnnotationAtomJSON>(makePath(this.resource, courseId), applyFilter(filter, atomicParams))
            .pipe(map(rows => rows.map(mapLastModified)))

    getForStudent = (labworkId: string): Observable<AnnotationAtom[]> =>
        this.http
            .getAll<AnnotationAtomJSON>(`labworks/${labworkId}/${this.resource}`, atomicParams)
            .pipe(map(rows => rows.map(mapLastModified)))

    fromReportCardEntry = (courseId: string, reportCardEntry: string): Observable<AnnotationAtom[]> =>
        this.getAll(courseId, {attribute: 'reportCardEntry', value: reportCardEntry})
}
