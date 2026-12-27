import {Component, computed, inject, signal} from '@angular/core'
import {ActivatedRoute} from '@angular/router'
import {UserContext} from '../security/user-context'
import {rxResource, toSignal} from '@angular/core/rxjs-interop'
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
    private readonly labworks = inject(LabworkService)
    private readonly params = toSignal(inject(ActivatedRoute).paramMap, {requireSync: true})

    readonly hasPermission = computed(() => this.user.canManageCourse(this.params().get('cid')!))
    readonly tab = signal(0)

    // Without a value while loading, nothing of the previous labwork is kept.
    readonly labwork = rxResource({
        params: this.params,
        stream: ({params}) => this.labworks.get(params.get('cid')!, params.get('lid')!)
    })
}
