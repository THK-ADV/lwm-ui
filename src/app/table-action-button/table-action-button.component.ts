import {Component, input, output} from '@angular/core'
import {actions, LWMActionType} from './lwm-actions'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'

@Component({
    selector: 'lwm-table-action-button',
    templateUrl: './table-action-button.component.html',
    styleUrls: ['./table-action-button.component.scss'],
    imports: [MatButton, MatTooltip, MatIcon]
})
export class TableActionButtonComponent {

    readonly definitions = actions
    readonly actions = input.required<readonly LWMActionType[]>()
    readonly performAction = output<LWMActionType>()
}
