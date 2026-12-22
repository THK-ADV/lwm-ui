import {HttpParams} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {map, Observable} from 'rxjs'
import {LabworkAtom} from '../models/labwork.model'
import {EvaluationPreview, EvaluationRule, LabworkRules} from '../models/report-card-evaluation'
import {makePath} from '../utils/component.utils'

@Injectable({
    providedIn: 'root'
})
export class EvaluationRulesService {
    private readonly http = inject(HttpService)

    private readonly path = 'evaluationRules'

    /** The rules of all labworks in a semester, which are usually evaluated alike. */
    getAll = (courseId: string, semesterId: string): Observable<LabworkRules[]> =>
        this.http.getAll(makePath(this.path, courseId), new HttpParams().set('semester', semesterId))

    get = ({course, semester, id}: LabworkAtom): Observable<LabworkRules> =>
        this.getAll(course.id, semester.id).pipe(map(labworks => labworks.find(labwork => labwork.id === id)!))

    /** Replaces the rules of all given labworks. Existing results stay until the next evaluation. */
    save = (courseId: string, labworks: string[], rules: EvaluationRule[]): Observable<unknown> =>
        this.http.put(makePath(this.path, courseId), {labworks, rules})

    /** Needs at least one labwork and one rule and changes nothing. */
    preview = (courseId: string, labworks: string[], rules: EvaluationRule[]): Observable<EvaluationPreview[]> =>
        this.http.create(`${makePath(this.path, courseId)}/preview`, {labworks, rules})
}
