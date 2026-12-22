import {dialogForm, numberField, textField} from '../shared-dialogs/forms/form.input'
import {Component, inject} from '@angular/core'
import {AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
import {CrudForm} from '../abstract-crud/crud-form'
import {Room, RoomProtocol} from '../models/room.model'
import {RoomService} from '../services/room.service'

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
        dialog: (mode, room) =>
            dialogForm(
                mode,
                'Raum',
                {
                    label: textField('Bezeichnung', room?.label, !!room),
                    description: textField('Beschreibung', room?.description),
                    capacity: numberField('Kapazität', room?.capacity)
                },
                values => values
            ),
        create: this.service.create,
        update: this.service.update
    }
}
