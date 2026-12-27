import {Component, input, output} from '@angular/core'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatIconButton} from '@angular/material/button'

export interface Card<Value, Entry> {
    value: Value
    entries: Entry[]
}

@Component({
    selector: 'lwm-card-list',
    templateUrl: './card-list.component.html',
    styleUrls: ['./card-list.component.scss'],
    imports: [MatIconButton, MatTooltip, MatIcon]
})
export class CardListComponent<Value, Entry> {
    readonly cards = input.required<Card<Value, Entry>[]>()
    readonly cardTitle = input.required<(card: Value) => string>()
    readonly leftEntryLabel = input.required<(entry: Entry) => string>()
    readonly rightEntryLabel = input.required<(entry: Entry) => string>()
    readonly canEdit = input(false)
    readonly edit = output<Value>()
}
