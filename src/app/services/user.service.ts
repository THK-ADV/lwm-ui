import {Injectable, inject} from '@angular/core'
import {Observable} from 'rxjs'
import {User} from '../models/user.model'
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
    type: string
    buddy: Buddy | null
    message: string
}

export interface Buddy {
    systemId: string
    id: string
}

export const isBuddy = (any: any): any is Buddy => {
    return (any as Buddy)?.id !== undefined && (any as Buddy)?.systemId !== undefined
}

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

    buddy = (labworkId: string, applicantId: string, buddySystemId: string) =>
        this.http.get<BuddyResult>(`labworks/${labworkId}/${this.path}/${applicantId}/buddies/${buddySystemId}`)

    createFromToken = (): Observable<User> => this.http.create(this.path, {})
}
