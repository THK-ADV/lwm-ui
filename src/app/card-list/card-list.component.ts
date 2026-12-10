import {Component, EventEmitter, Input, Output} from '@angular/core'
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
    standalone: true,
    imports: [MatButton, MatTooltip, MatIcon, MatList, MatListItem]
})
export class CardListComponent<Value, Entry> {

    @Input() cards: Card<Value, Entry>[] = []
    @Input() canEdit: () => boolean = () => false
    @Input() onEdit: (card: Value) => void = _ => {}
    @Input() leftEntryLabel: (entry: Entry) => string = _ => ''
    @Input() rightEntryLabel: (entry: Entry) => string = _ => ''
    @Input() cardTitle: (card: Value) => string = _ => ''

    @Output() onEntryClick = new EventEmitter<Entry>()
}
