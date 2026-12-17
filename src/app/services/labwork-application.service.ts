import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {map} from 'rxjs/operators'
import {
    LabworkApplication,
    LabworkApplicationJSON,
    LabworkApplicationProtocol
} from '../models/labwork.application.model'
import {UniqueEntity} from '../models/unique.entity.model'
import {makePath} from '../utils/component.utils'
import {mapLastModified} from '../utils/http-utils'

type SavedApplicationJSON = LabworkApplicationJSON & {labwork: UniqueEntity}
type SavedApplication = LabworkApplication & {labwork: UniqueEntity}

@Injectable({
    providedIn: 'root'
})
export class LabworkApplicationService {
    private http = inject(HttpService)

    private readonly path = 'labworkApplications'

    count = (courseId: string, labworkId: string): Observable<number> =>
        this.http.get(`${makePath(this.path, courseId, labworkId)}/count`)

    getAllByLabwork = (courseId: string, labworkId: string): Observable<LabworkApplication[]> =>
        this.http
            .getAll<LabworkApplicationJSON>(makePath(this.path, courseId, labworkId))
            .pipe(map(rows => rows.map(mapLastModified)))

    createForSelf = (protocol: LabworkApplicationProtocol) => this.create(this.path, protocol)

    createForOther = (courseId: string, protocol: LabworkApplicationProtocol) =>
        this.create(makePath(this.path, courseId), protocol)

    deleteForSelf = (id: string): Observable<UniqueEntity> => this.http.deleteById(this.path, id)

    deleteForOther = (courseId: string, id: string): Observable<UniqueEntity> =>
        this.http.deleteById(makePath(this.path, courseId), id)

    updateForSelf = (protocol: LabworkApplicationProtocol, id: string) => this.update(this.path, id, protocol)

    updateForOther = (courseId: string, protocol: LabworkApplicationProtocol, id: string) =>
        this.update(makePath(this.path, courseId), id, protocol)

    download = (courseId: string, labworkId: string): Observable<Blob> =>
        this.http.downloadXlsSheet(makePath(this.path, courseId, labworkId) + '/sheet')

    private create = (path: string, protocol: LabworkApplicationProtocol): Observable<SavedApplication> =>
        this.http.create<LabworkApplicationProtocol, SavedApplicationJSON>(path, protocol).pipe(map(mapLastModified))

    private update = (path: string, id: string, protocol: LabworkApplicationProtocol): Observable<SavedApplication> =>
        this.http
            .putById<LabworkApplicationProtocol, SavedApplicationJSON>(path, id, protocol)
            .pipe(map(mapLastModified))
}
