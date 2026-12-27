import {HttpParams} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Role} from '../models/role.model'
import {Observable} from 'rxjs'
import {makePath} from '../utils/component.utils'

@Injectable({
    providedIn: 'root'
})
export class RoleService {
    private http = inject(HttpService)

    private readonly path = 'roles'

    courseRelatedRoles = (courseId: string): Observable<Role[]> =>
        this.http.getAll(makePath(this.path, courseId), new HttpParams().set('select', 'courseRelated'))
}
