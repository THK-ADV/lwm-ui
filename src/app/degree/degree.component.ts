import {Component, inject, ChangeDetectionStrategy} from '@angular/core'
import {Creatable, TableHeaderColumn, AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
import {Observable} from 'rxjs'
import {Degree, DegreeProtocol} from '../models/degree.model'
import {DegreeService} from '../services/degree.service'
import {isUniqueEntity} from '../models/unique.entity.model'
import {FormInputString} from '../shared-dialogs/forms/form.input.string'

@Component({
    selector: 'lwm-degree',
    templateUrl: './degree.component.html',
    styleUrls: ['./degree.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractCrudComponent]
})
export class DegreeComponent {
    private service = inject(DegreeService)

    columns: TableHeaderColumn[]
    degrees$: Observable<Degree[]>
    creatable: Creatable<DegreeProtocol, Degree>

    constructor() {
        this.columns = [
            {attr: 'label', title: 'Bezeichnung'},
            {attr: 'abbreviation', title: 'Abkürzung'}
        ]

        this.degrees$ = this.service.getAll()
        this.creatable = {
            dialogTitle: 'Studiengang',
            emptyProtocol: () => ({label: '', abbreviation: ''}),
            makeInput: (attr, d) => {
                switch (attr) {
                    case 'label':
                        return {isDisabled: false, data: new FormInputString(d.label)}
                    case 'abbreviation':
                        return {isDisabled: isUniqueEntity(d), data: new FormInputString(d.abbreviation)}
                }
            },
            commitProtocol: (p, s) => ({...p, abbreviation: s?.abbreviation ?? p.abbreviation}),
            update: this.service.update
        }
    }
}
