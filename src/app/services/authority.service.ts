import {Injectable, inject} from '@angular/core'
import {AuthorityAtom, AuthorityProtocol} from '../models/authority.model'
import {Observable} from 'rxjs'
import {atomicParams, HttpService} from './http.service'
import {makePath} from '../utils/component.utils'

@Injectable({
    providedIn: 'root'
})
export class AuthorityService {
    private http = inject(HttpService)

    private readonly path = 'authorities'

    getAuthorities = (systemId: string): Observable<AuthorityAtom[]> =>
        this.http.getAll(this.path, atomicParams.set('systemId', systemId))

    getAuthoritiesForCourse = (courseId: string): Observable<AuthorityAtom[]> =>
        this.http.getAll(this.path, atomicParams.set('course', courseId))

    create = (courseId: string, protocol: AuthorityProtocol): Observable<AuthorityAtom> =>
        this.http.create(makePath(this.path, courseId), protocol, atomicParams)

    delete = (courseId: string, id: string): Observable<AuthorityAtom> =>
        this.http.deleteById(makePath(this.path, courseId), id)
}
