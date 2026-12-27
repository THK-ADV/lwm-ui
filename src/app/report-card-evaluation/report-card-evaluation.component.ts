import {Component, computed, inject, signal} from '@angular/core'
import {ActivatedRoute} from '@angular/router'
import {UserContext} from '../security/user-context'
import {toSignal} from '@angular/core/rxjs-interop'
import {catchError, EMPTY} from 'rxjs'
import {LabworkService} from '../services/labwork.service'
import {EvaluationRulesComponent} from './evaluation-rules/evaluation-rules.component'
import {EvaluationListComponent} from './evaluation-list/evaluation-list.component'
import {MatTabGroup, MatTab, MatTabContent} from '@angular/material/tabs'

@Component({
    selector: 'lwm-report-card-evaluation',
    templateUrl: './report-card-evaluation.component.html',
    imports: [MatTabGroup, MatTab, MatTabContent, EvaluationListComponent, EvaluationRulesComponent]
})
export class ReportCardEvaluationComponent {
    private readonly user = inject(UserContext)
    private readonly params = inject(ActivatedRoute).snapshot.paramMap
    private readonly course = this.params.get('cid')!

    readonly hasPermission = computed(() => this.user.canManageCourse(this.course))
    readonly tab = signal(0)

    // toSignal would throw the error again on every read. HttpService has already reported it.
    readonly labwork = toSignal(
        inject(LabworkService)
            .get(this.course, this.params.get('lid')!)
            .pipe(catchError(() => EMPTY))
    )
}
