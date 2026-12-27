import {Component, input, output} from '@angular/core'
import {actions, LWMActionType} from '../table-action-button/lwm-actions'
import {MatIcon} from '@angular/material/icon'
import {MatButton} from '@angular/material/button'

@Component({
    selector: 'lwm-abstract-header',
    templateUrl: './abstract-header.component.html',
    styleUrls: ['./abstract-header.component.scss'],
    imports: [MatButton, MatIcon]
})
export class AbstractHeaderComponent {
    readonly headerTitle = input.required<string>()
    readonly actionTypes = input<readonly LWMActionType[]>([])

    readonly performAction = output<LWMActionType>()

    readonly actions = actions
}
