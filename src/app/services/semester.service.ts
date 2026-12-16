import {Injectable, inject} from '@angular/core'
import {Observable} from 'rxjs'
import {HttpService} from './http.service'
import {map} from 'rxjs/operators'
import {Semester, SemesterJSON, SemesterProtocol} from '../models/semester.model'
import {mapSemesterJSON} from '../utils/http-utils'

@Injectable({
    providedIn: 'root'
})
export class SemesterService {
    private http = inject(HttpService)

    private path = 'semesters'

    create = (protocol: SemesterProtocol): Observable<Semester> =>
        this.http.create<SemesterProtocol, SemesterJSON>(this.path, protocol).pipe(map(mapSemesterJSON))

    delete = (id: string): Observable<Semester> => this.http.deleteById(this.path, id)

    getAll = (): Observable<Semester[]> =>
        this.http.getAll<SemesterJSON>(this.path).pipe(map(rows => rows.map(mapSemesterJSON)))

    update = (protocol: SemesterProtocol, id: string): Observable<Semester> =>
        this.http.putById<SemesterProtocol, SemesterJSON>(this.path, id, protocol).pipe(map(mapSemesterJSON))
}
