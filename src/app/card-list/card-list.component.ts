import {Component, input, output, ChangeDetectionStrategy} from '@angular/core'
import {MatList, MatListItem} from '@angular/material/list'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'

export interface Card<Value, Entry> {
    value: Value
    entries: Entry[]
}

@Component({
    selector: 'lwm-card-list',
    templateUrl: './card-list.component.html',
    styleUrls: ['./card-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatButton, MatTooltip, MatIcon, MatList, MatListItem]
})
export class CardListComponent<Value, Entry> {

    readonly cards = input<Card<Value, Entry>[]>([])
    readonly canEdit = input<() => boolean>(() => false)
    readonly onEdit = input<(card: Value) => void>(_ => { })
    readonly leftEntryLabel = input<(entry: Entry) => string>(_ => '')
    readonly rightEntryLabel = input<(entry: Entry) => string>(_ => '')
    readonly cardTitle = input<(card: Value) => string>(_ => '')

    readonly onEntryClick = output<Entry>()
}
