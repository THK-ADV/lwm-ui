import {Component, input, output} from '@angular/core'
import {RouterLink} from '@angular/router'
import {actionOf, LWMActionType} from '../table-action-button/lwm-actions'
import {MatIcon} from '@angular/material/icon'
import {MatButton} from '@angular/material/button'

export interface ActionType {
    type: LWMActionType
    label?: string
}

export interface BackLink {
    label: string
    path: string | string[]
}

@Component({
    selector: 'lwm-abstract-header',
    templateUrl: './abstract-header.component.html',
    styleUrls: ['./abstract-header.component.scss'],
    imports: [MatButton, MatIcon, RouterLink]
})
export class AbstractHeaderComponent {
    readonly headerTitle = input.required<string>()
    readonly actionTypes = input<ActionType[]>([])
    readonly back = input<BackLink>()
    /** 1 for the page, 2 for a section below the header of a labwork */
    readonly level = input<1 | 2>(1)

    readonly performAction = output<ActionType>()

    readonly actionOf = actionOf
}
