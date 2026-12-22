import {Injectable, inject} from '@angular/core'
import {HttpParams} from '@angular/common/http'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {EvaluationResult, EvaluationResultJSON, EvaluationRule} from '../models/report-card-evaluation'
import {makePath} from '../utils/component.utils'
import {map} from 'rxjs/operators'

/** The results of all students of a labwork. */
const results = (response: Observable<EvaluationResultJSON[]>): Observable<EvaluationResult[]> =>
    response.pipe(
        map(rows => rows.map(row => ({...row, lastModified: row.lastModified ? new Date(row.lastModified) : null})))
    )

@Injectable({
    providedIn: 'root'
})
export class ReportCardEvaluationService {
    private readonly http = inject(HttpService)

    private readonly path = 'reportCardEvaluations'

    getAll = (courseId: string, labworkId: string) =>
        results(this.http.getAll(makePath(this.path, courseId, labworkId)))

    /**
     * Applies the given rules, which have to be the saved ones of all given labworks. Only with `overwrite`, students
     * who already passed are evaluated again. Answers how many results are passed and failed afterwards.
     */
    evaluate = (
        courseId: string,
        labworks: string[],
        rules: EvaluationRule[],
        overwrite: boolean
    ): Observable<{passed: number; failed: number}> =>
        this.http.create(makePath(this.path, courseId), {labworks, rules}, new HttpParams().set('overwrite', overwrite))

    /** Decides by hand. No evaluation changes the result afterwards. */
    decide = (courseId: string, labworkId: string, studentId: string, passed: boolean) =>
        results(this.http.putById(makePath(this.path, courseId, labworkId), studentId, {passed}))

    /** Takes a decision by hand back, which leaves the student without a result until the next evaluation. */
    withdraw = (courseId: string, labworkId: string, studentId: string) =>
        results(this.http.deleteById(makePath(this.path, courseId, labworkId), studentId))

    download = (courseId: string, labworkId: string): Observable<Blob> =>
        this.http.downloadXlsSheet(makePath(this.path, courseId, labworkId) + '/sheet')
}
