import {Component, EventEmitter, Input, Output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {AbstractClosingViewComponent} from '../../abstract-closing-view/abstract-closing-view.component'

@Component({
    selector: 'lwm-closing',
    templateUrl: './closing.component.html',
    styleUrls: ['./closing.component.scss'],
    standalone: true,
    imports: [AbstractClosingViewComponent]
})
export class ClosingComponent {

    @Input() labwork: Readonly<LabworkAtom>
    @Input() reportCards: Readonly<number>
    @Input() hasPermission: Readonly<boolean>

    @Output() labworkUpdate: EventEmitter<LabworkAtom>

    constructor() {
        this.labworkUpdate = new EventEmitter<LabworkAtom>()
    }
}
