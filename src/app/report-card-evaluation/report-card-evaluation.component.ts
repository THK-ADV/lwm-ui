import {Component, inject, ChangeDetectionStrategy} from '@angular/core'
import {ActivatedRoute} from '@angular/router'
import {hasCourseManagerPermission} from '../security/user-authority-resolver'
import {params} from '../resolver/course-labwork-param-resolver'
import {Observable} from 'rxjs'
import {LabworkAtom} from '../models/labwork.model'
import {LabworkService} from '../services/labwork.service'
import {AsyncPipe} from '@angular/common'
import {EvaluationPatternComponent} from './evaluation-pattern/evaluation-pattern.component'
import {EvaluationListComponent} from './evaluation-list/evaluation-list.component'
import {MatTabGroup, MatTab, MatTabContent} from '@angular/material/tabs'

@Component({
    selector: 'lwm-report-card-evaluation',
    templateUrl: './report-card-evaluation.component.html',
    styleUrls: ['./report-card-evaluation.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatTabGroup, MatTab, MatTabContent, EvaluationListComponent, EvaluationPatternComponent, AsyncPipe]
})
export class ReportCardEvaluationComponent {
    private readonly route = inject(ActivatedRoute)
    private readonly labworkService = inject(LabworkService)

    hasPermission = false
    labworkId: string
    courseId: string

    labwork$: Observable<LabworkAtom>

    constructor() {
        const {course, labwork} = params(this.route)
        this.hasPermission = hasCourseManagerPermission(this.route, course)
        this.labwork$ = this.labworkService.get(course, labwork)
    }
}
