import {Injectable, inject} from '@angular/core'
import {AuthorityAtom, AuthorityProtocol} from '../models/authority.model'
import {Observable} from 'rxjs'
import {HttpService} from './http.service'
import {makePath} from '../utils/component.utils'

@Injectable({
    providedIn: 'root'
})
export class AuthorityService {
    private http = inject(HttpService)

    private readonly path = 'authorities'

    getOwn = (): Observable<AuthorityAtom[]> => this.http.getAll(this.path)

    getAuthoritiesForCourse = (courseId: string): Observable<AuthorityAtom[]> =>
        this.http.getAll(makePath(this.path, courseId))

    create = (courseId: string, protocol: AuthorityProtocol): Observable<AuthorityAtom> =>
        this.http.create(makePath(this.path, courseId), protocol)

    delete = (courseId: string, id: string): Observable<Pick<AuthorityAtom, 'id'>> =>
        this.http.deleteById(makePath(this.path, courseId), id)
}
