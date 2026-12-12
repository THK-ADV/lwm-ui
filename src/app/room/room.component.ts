import {Component, inject} from '@angular/core'
import {AbstractCrudComponent, Deletable} from '../abstract-crud/abstract-crud.component'
import {CrudForm} from '../abstract-crud/crud-form'
import {createProtocol} from '../models/protocol.model'
import {Room, RoomProtocol} from '../models/room.model'
import {RoomService} from '../services/room.service'
import {FormInputString} from '../shared-dialogs/forms/form.input.string'
import {FormInputNumber} from '../shared-dialogs/forms/form.input.number'

@Component({
    selector: 'lwm-room',
    templateUrl: './room.component.html',
    styleUrls: ['./room.component.scss'],
    imports: [AbstractCrudComponent]
})
export class RoomComponent {
    private readonly service = inject(RoomService)

    readonly rooms$ = this.service.getAll()
    readonly form: CrudForm<RoomProtocol, Room> = {
        title: 'Raum',
        fields: [
            {attr: 'label', title: 'Bezeichnung', fixedOnEdit: true, input: r => new FormInputString(r?.label ?? '')},
            {attr: 'description', title: 'Beschreibung', input: r => new FormInputString(r?.description ?? '')},
            {attr: 'capacity', title: 'Kapazität', input: r => new FormInputNumber(r?.capacity ?? 0)}
        ],
        makeProtocol: (output, room) => createProtocol(output, {label: room?.label ?? '', description: '', capacity: 0}),
        create: this.service.create,
        update: this.service.update
    }
    readonly deletable: Deletable<Room> = {titleForDialog: room => room.label, delete: this.service.delete}
}
