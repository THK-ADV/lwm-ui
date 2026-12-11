import {Component, OnInit, computed, input, ChangeDetectionStrategy} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {ScheduleEntryAtom} from '../../../models/schedule-entry.model'
import {AbstractGroupViewComponent} from '../../abstract-group-view/abstract-group-view.component'
import {AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-group-immutable',
    templateUrl: './group-immutable.component.html',
    styleUrls: ['./group-immutable.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, AbstractGroupViewComponent]
})
export class GroupImmutableComponent implements OnInit {

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly scheduleEntries = input<Readonly<ScheduleEntryAtom[]>>([])

    readonly headerTitle = computed(() => `Gruppen für ${this.labwork().label}`)

    ngOnInit() {
        console.log('group immutable component loaded')
    }
}
