import {Injectable, inject} from '@angular/core'
import {map, Observable} from 'rxjs'
import {AuthorityAtom} from '../models/authority.model'
import {hasCampusId, User} from '../models/user.model'
import {HttpParams} from '@angular/common/http'
import {HttpService} from './http.service'
import {makePath} from '../utils/component.utils'

interface UserFilter {
    status?: Array<'student' | 'employee' | 'lecturer'>
    degree?: string
}

/** A row of the user administration. */
export interface UserOverview extends User {
    email: string
    enrollment: string | null
}

export interface BuddyResult {
    message: string
}

export type Buddy = Pick<User, 'id' | 'campusId'>

export const isBuddy = (value: Partial<Buddy> | string | null): value is Buddy =>
    !!value && typeof value !== 'string' && !!value.id && hasCampusId(value.campusId)

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private http = inject(HttpService)

    private path = 'users'

    getBuddies = (degree: string): Observable<Buddy[]> => this.http.getAll(`${this.path}/buddies/${degree}`)

    getAllWithFilter = (filter: UserFilter): Observable<User[]> =>
        this.http.getAll(`${this.path}/people`, new HttpParams({fromObject: {...filter}}))

    allStudentsRestricted = (courseId: string): Observable<User[]> =>
        this.http.getAll(makePath(this.path + '/students', courseId))

    getAllRestricted = (courseId: string, filter: UserFilter = {}): Observable<User[]> =>
        this.http.getAll(makePath(this.path, courseId), new HttpParams({fromObject: {...filter}}))

    getOverview = (): Observable<UserOverview[]> => this.http.getAll(this.path)

    buddy = (labworkId: string, applicantId: string, buddyCampusId: string) =>
        this.http.get<BuddyResult>(
            `labworks/${labworkId}/${this.path}/${applicantId}/buddies/${encodeURIComponent(buddyCampusId)}`
        )

    login = (): Observable<AuthorityAtom[]> =>
        this.http.create<object, {authorities: AuthorityAtom[]}>(this.path, {}).pipe(map(result => result.authorities))
}
