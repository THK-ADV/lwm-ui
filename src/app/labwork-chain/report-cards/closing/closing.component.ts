import {Component, input, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {AbstractClosingViewComponent} from '../../abstract-closing-view/abstract-closing-view.component'

@Component({
    selector: 'lwm-closing',
    templateUrl: './closing.component.html',
    styleUrls: ['./closing.component.scss'],
    imports: [AbstractClosingViewComponent]
})
export class ClosingComponent {

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly reportCards = input.required<Readonly<number>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly labworkUpdate = output<LabworkAtom>()

    constructor() {
    }
}
