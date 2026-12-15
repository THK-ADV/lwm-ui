import {Component, input, output} from '@angular/core'
import {actions, LWMActionType} from '../table-action-button/lwm-actions'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'

export interface ActionType {
    type: LWMActionType
    label?: string
}

@Component({
    selector: 'lwm-abstract-header',
    templateUrl: './abstract-header.component.html',
    styleUrls: ['./abstract-header.component.scss'],
    imports: [MatButton, MatTooltip, MatIcon]
})
export class AbstractHeaderComponent {
    readonly headerTitle = input.required<string>()
    readonly actionTypes = input<ActionType[]>([])

    readonly performAction = output<ActionType>()

    readonly actions = actions
}
