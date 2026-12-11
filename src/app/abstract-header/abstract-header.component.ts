import {Component, computed, input, output, ChangeDetectionStrategy} from '@angular/core'
import {action, LWMAction, LWMActionType} from '../table-action-button/lwm-actions'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'

export interface ActionType {
    type: LWMActionType
    label: string | undefined
}

@Component({
    selector: 'lwm-abstract-header',
    templateUrl: './abstract-header.component.html',
    styleUrls: ['./abstract-header.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatButton, MatTooltip, MatIcon]
})
export class AbstractHeaderComponent {
    readonly headerTitle = input.required<string>()
    readonly actionTypes = input<ActionType[]>([])

    readonly performAction = output<ActionType>()

    readonly actions = computed(() =>
        this.actionTypes().map(a => ({action: action(a.type), label: a.label}))
    )

    onClick = (a: { action: LWMAction; label: string | undefined }) =>
        this.performAction.emit({type: a.action.type, label: a.label})
}
