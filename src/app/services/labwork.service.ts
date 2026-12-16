import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {HttpParams} from '@angular/common/http'
import {Labwork, LabworkAtom, LabworkAtomJSON, LabworkProtocol} from '../models/labwork.model'
import {makePath} from '../utils/component.utils'
import {map} from 'rxjs/operators'
import {mapLabworkJSON} from '../utils/http-utils'

/** The number of applications is null without the permission to read them. */
interface ApplicationCount {
    applications: number | null
}

export type LabworkWithApplications = LabworkAtom & ApplicationCount

@Injectable({
    providedIn: 'root'
})
export class LabworkService {
    private http = inject(HttpService)

    private readonly path = 'labworks'

    get = (courseId: string, id: string): Observable<LabworkAtom> =>
        this.http.getById<LabworkAtomJSON>(makePath(this.path, courseId), id).pipe(map(mapLabworkJSON))

    getAll = (courseId: string, semester?: string): Observable<LabworkWithApplications[]> =>
        this.http
            .getAll<LabworkAtomJSON & ApplicationCount>(makePath(this.path, courseId), this.withSemester(semester))
            .pipe(map(rows => rows.map(row => ({...mapLabworkJSON(row), applications: row.applications}))))

    delete = (courseId: string, id: string): Observable<Labwork> =>
        this.http.deleteById(makePath(this.path, courseId), id)

    update = (courseId: string, labwork: LabworkProtocol, id: string): Observable<LabworkAtom> =>
        this.http
            .putById<LabworkProtocol, LabworkAtomJSON>(makePath(this.path, courseId), id, labwork)
            .pipe(map(mapLabworkJSON))

    create = (courseId: string, labwork: LabworkProtocol): Observable<LabworkAtom> =>
        this.http
            .create<LabworkProtocol, LabworkAtomJSON>(makePath(this.path, courseId), labwork)
            .pipe(map(mapLabworkJSON))

    private withSemester = (semester?: string): HttpParams | undefined => {
        return semester ? new HttpParams().set('semester', semester) : undefined
    }
}
