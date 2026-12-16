import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {makePath} from '../utils/component.utils'
import {GroupAtom} from '../models/group.model'

@Injectable({
    providedIn: 'root'
})
export class GroupService {
    private readonly http = inject(HttpService)

    private readonly path = 'groups'

    getAll = (courseId: string, labworkId: string): Observable<GroupAtom[]> =>
        this.http.getAll(makePath(this.path, courseId, labworkId))

    download = (courseId: string, labworkId: string): Observable<Blob> =>
        this.http.downloadXlsSheet(makePath(this.path, courseId, labworkId) + '/sheet')
}
