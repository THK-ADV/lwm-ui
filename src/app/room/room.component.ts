import {Component, inject, ChangeDetectionStrategy} from '@angular/core'
import {Creatable, Deletable, TableHeaderColumn, AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
import {Observable} from 'rxjs'
import {Room, RoomProtocol} from '../models/room.model'
import {RoomService} from '../services/room.service'
import {FormInputString} from '../shared-dialogs/forms/form.input.string'
import {isUniqueEntity} from '../models/unique.entity.model'
import {FormInputNumber} from '../shared-dialogs/forms/form.input.number'

@Component({
    selector: 'lwm-room',
    templateUrl: './room.component.html',
    styleUrls: ['./room.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractCrudComponent]
})
export class RoomComponent {
    private readonly service = inject(RoomService)

    columns: TableHeaderColumn[]
    rooms$: Observable<Room[]>
    creatable: Creatable<RoomProtocol, Room>
    deletable: Deletable<Room>

    constructor() {
        this.columns = [
            {attr: 'label', title: 'Bezeichnung'},
            {attr: 'description', title: 'Beschreibung'},
            {attr: 'capacity', title: 'Kapazität'}
        ]

        this.rooms$ = this.service.getAll()
        this.creatable = {
            dialogTitle: 'Raum',
            emptyProtocol: () => ({label: '', description: '', capacity: 0}),
            makeInput: (attr, e) => {
                switch (attr) {
                    case 'label':
                        return {isDisabled: isUniqueEntity(e), data: new FormInputString(e.label)}
                    case 'description':
                        return {isDisabled: false, data: new FormInputString(e.description)}
                    case 'capacity':
                        return {isDisabled: false, data: new FormInputNumber(e.capacity)}
                }
            },
            commitProtocol: (p, s) => ({...p, label: s?.label ?? p.label}),
            create: this.service.create,
            update: this.service.update
        }
        this.deletable = {
            titleForDialog: _ => _.label,
            delete: this.service.delete
        }
    }

}
