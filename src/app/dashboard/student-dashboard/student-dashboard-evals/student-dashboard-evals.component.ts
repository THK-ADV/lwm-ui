import {Component, OnInit, input, ChangeDetectionStrategy} from '@angular/core'
import {DashboardEvaluationResult} from '../../../models/dashboard.model'

@Component({
    selector: 'lwm-student-dashboard-evals',
    templateUrl: './student-dashboard-evals.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./student-dashboard-evals.component.scss']
})
export class StudentDashboardEvalsComponent implements OnInit {

    // TODO style

    readonly evals = input.required<DashboardEvaluationResult[]>()

    constructor() {
    }

    ngOnInit(): void {
    }

    hasPassedLabworks = () =>
        this.evals().length > 0
}
