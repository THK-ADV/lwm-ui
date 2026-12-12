import {Injectable, inject} from '@angular/core'
import {atomicParams, HttpService} from './http.service'
import {CourseAtom} from '../models/course.model'
import {Observable} from 'rxjs'

export interface CourseProtocol {
    label: string
    description: string
    abbreviation: string
    lecturer: string
    semesterIndex: number
}

@Injectable({
    providedIn: 'root'
})
export class CourseService {
    private http = inject(HttpService)

    private path = 'courses'

    get = (id: string): Observable<CourseAtom> => this.http.getById(this.path, id)

    create = (protocol: CourseProtocol): Observable<CourseAtom> => this.http
        .create<CourseProtocol, CourseAtom>(this.path, protocol, atomicParams)

    getAll = (): Observable<CourseAtom[]> => this.http.getAll(this.path)

    update = (protocol: CourseProtocol, id: string): Observable<CourseAtom> => this.http
        .putById(this.path, id, protocol, atomicParams)
}
