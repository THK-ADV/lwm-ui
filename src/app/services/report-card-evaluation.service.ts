import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {ReportCardEvaluation, ReportCardEvaluationJSON} from '../models/report-card-evaluation'
import {makePath} from '../utils/component.utils'
import {map} from 'rxjs/operators'
import {mapLastModified} from '../utils/http-utils'

@Injectable({
    providedIn: 'root'
})
export class ReportCardEvaluationService {
    private readonly http = inject(HttpService)

    private path = 'reportCardEvaluations'

    create = (courseId: string, labworkId: string): Observable<ReportCardEvaluation[]> =>
        this.http
            .create<Object, ReportCardEvaluationJSON[]>(makePath(this.path, courseId, labworkId), {})
            .pipe(map(rows => rows.map(mapLastModified)))

    getAll = (courseId: string, labworkId: string): Observable<ReportCardEvaluation[]> =>
        this.http
            .getAll<ReportCardEvaluationJSON>(makePath(this.path, courseId, labworkId))
            .pipe(map(rows => rows.map(mapLastModified)))

    download = (courseId: string, labworkId: string): Observable<Blob> =>
        this.http.downloadXlsSheet(makePath(this.path, courseId, labworkId) + '/sheet')
}
