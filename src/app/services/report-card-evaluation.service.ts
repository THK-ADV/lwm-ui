import {Injectable, inject} from '@angular/core'
import {atomicParams, HttpService} from './http.service'
import {Observable} from 'rxjs'
import {ReportCardEvaluationAtom, ReportCardEvaluationAtomJSON} from '../models/report-card-evaluation'
import {makePath} from '../utils/component.utils'
import {map} from 'rxjs/operators'
import {convertManyReportCardEvaluations} from '../utils/http-utils'

@Injectable({
    providedIn: 'root'
})
export class ReportCardEvaluationService {
    private readonly http = inject(HttpService)

    private path = 'reportCardEvaluations'

    create = (courseId: string, labworkId: string): Observable<ReportCardEvaluationAtom[]> =>
        this.http.create<Object, ReportCardEvaluationAtomJSON[]>(makePath(this.path, courseId, labworkId), {}, atomicParams)
            .pipe(map(convertManyReportCardEvaluations))

    getAll = (courseId: string, labworkId: string): Observable<ReportCardEvaluationAtom[]> =>
        this.http.getAll<ReportCardEvaluationAtomJSON>(makePath(this.path, courseId, labworkId), atomicParams)
            .pipe(map(convertManyReportCardEvaluations))

    download = (courseId: string, labworkId: string): Observable<Blob> =>
        this.http.downloadXlsSheet(makePath(this.path, courseId, labworkId) + '/sheet')
}
