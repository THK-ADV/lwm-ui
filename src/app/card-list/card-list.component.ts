import {Component, input} from '@angular/core'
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
    readonly cards = input<Card<Value, Entry>[]>([])
    readonly canEdit = input<() => boolean>(() => false)
    readonly onEdit = input<(card: Value) => void>(_ => {})
    readonly leftEntryLabel = input<(entry: Entry) => string>(_ => '')
    readonly rightEntryLabel = input<(entry: Entry) => string>(_ => '')
    readonly cardTitle = input<(card: Value) => string>(_ => '')
}
