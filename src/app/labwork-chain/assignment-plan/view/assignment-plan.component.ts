import {Component, input, ChangeDetectionStrategy} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {AssignmentEntry} from '../../../models/assignment-plan.model'
import {AbstractAssignmentPlanViewComponent} from '../../abstract-assignment-plan-view/abstract-assignment-plan-view.component'

@Component({
    selector: 'lwm-assignment-plan',
    templateUrl: './assignment-plan.component.html',
    styleUrls: ['./assignment-plan.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractAssignmentPlanViewComponent]
})
export class AssignmentPlanComponent {
    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly assignmentEntries = input.required<Readonly<AssignmentEntry[]>>()
}
