import {dialogForm, textField} from '../shared-dialogs/forms/form.input'
import {Component, inject} from '@angular/core'
import {AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
import {CrudForm} from '../abstract-crud/crud-form'
import {Degree, DegreeProtocol} from '../models/degree.model'
import {DegreeService} from '../services/degree.service'

@Component({
    selector: 'lwm-degree',
    templateUrl: './degree.component.html',
    imports: [AbstractCrudComponent]
})
export class DegreeComponent {
    private readonly service = inject(DegreeService)

    readonly degrees$ = this.service.getAll()
    readonly form: CrudForm<DegreeProtocol, Degree> = {
        dialog: (mode, degree) =>
            dialogForm(
                mode,
                'Studiengang',
                {
                    label: textField('Bezeichnung', degree?.label),
                    abbreviation: textField('Abkürzung', degree?.abbreviation, !!degree)
                },
                values => values
            ),
        update: this.service.update
    }
}
