import {Component, inject} from '@angular/core'
import {AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
import {CrudForm} from '../abstract-crud/crud-form'
import {createProtocol} from '../models/protocol.model'
import {Degree, DegreeProtocol} from '../models/degree.model'
import {DegreeService} from '../services/degree.service'
import {FormInputString} from '../shared-dialogs/forms/form.input.string'

@Component({
    selector: 'lwm-degree',
    templateUrl: './degree.component.html',
    styleUrls: ['./degree.component.scss'],
    imports: [AbstractCrudComponent]
})
export class DegreeComponent {
    private readonly service = inject(DegreeService)

    readonly degrees$ = this.service.getAll()
    readonly form: CrudForm<DegreeProtocol, Degree> = {
        title: 'Studiengang',
        fields: [
            {attr: 'label', title: 'Bezeichnung', input: d => new FormInputString(d?.label ?? '')},
            {attr: 'abbreviation', title: 'Abkürzung', fixedOnEdit: true, input: d => new FormInputString(d?.abbreviation ?? '')}
        ],
        makeProtocol: (output, degree) => createProtocol(output, {label: '', abbreviation: degree?.abbreviation ?? ''}),
        update: this.service.update
    }
}
