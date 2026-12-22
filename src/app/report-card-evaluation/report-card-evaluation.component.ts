import {Component, computed, inject, signal} from '@angular/core'
import {ActivatedRoute} from '@angular/router'
import {UserContext} from '../security/user-context'
import {params} from '../resolver/course-labwork-param-resolver'
import {Observable} from 'rxjs'
import {LabworkAtom} from '../models/labwork.model'
import {LabworkService} from '../services/labwork.service'
import {AsyncPipe} from '@angular/common'
import {EvaluationRulesComponent} from './evaluation-rules/evaluation-rules.component'
import {EvaluationListComponent} from './evaluation-list/evaluation-list.component'
import {MatTabGroup, MatTab, MatTabContent} from '@angular/material/tabs'

@Component({
    selector: 'lwm-report-card-evaluation',
    templateUrl: './report-card-evaluation.component.html',
    styleUrls: ['./report-card-evaluation.component.scss'],
    imports: [MatTabGroup, MatTab, MatTabContent, EvaluationListComponent, EvaluationRulesComponent, AsyncPipe]
})
export class ReportCardEvaluationComponent {
    private readonly user = inject(UserContext)
    private readonly route = inject(ActivatedRoute)
    private readonly labworkService = inject(LabworkService)

    readonly hasPermission = computed(() => this.user.canManageCourse(params(this.route).course))
    readonly tab = signal(0)

    labwork$: Observable<LabworkAtom>

    constructor() {
        const {course, labwork} = params(this.route)
        this.labwork$ = this.labworkService.get(course, labwork)
    }
}
