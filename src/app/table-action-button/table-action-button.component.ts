import {Component, EventEmitter, Input, Output} from '@angular/core'
import {LWMAction, LWMActionType} from './lwm-actions'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'

@Component({
    selector: 'lwm-table-action-button',
    templateUrl: './table-action-button.component.html',
    styleUrls: ['./table-action-button.component.scss'],
    standalone: true,
    imports: [MatButton, MatTooltip, MatIcon]
})
export class TableActionButtonComponent { // TODO apply this everywhere

    @Input() actions: LWMAction[]
    @Output() performAction: EventEmitter<LWMActionType> = new EventEmitter()
}
