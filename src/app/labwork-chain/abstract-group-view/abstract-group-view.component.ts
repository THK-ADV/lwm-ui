import {Component, computed, input, ChangeDetectionStrategy} from '@angular/core'
import {Group} from '../../models/group.model'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {Card, CardListComponent} from '../../card-list/card-list.component'
import {Time} from '../../models/time.model'
import {_groupBy, dateOrderingASC} from '../../utils/functions'

export interface ScheduleEntryLike {
    group: Group
    date: Date
    start: Time
    end: Time
}

@Component({
    selector: 'lwm-abstract-group-view',
    templateUrl: './abstract-group-view.component.html',
    styleUrls: ['./abstract-group-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [CardListComponent]
})
export class AbstractGroupViewComponent {

    readonly entries = input.required<Readonly<ScheduleEntryLike[]>>()

    readonly groups = computed(() => this.toCardGroups(this.entries()))

    cardTitle = (group: Group) => `${group.label} - ${group.members.length} Teilnehmer`

    canEdit = () => false

    onEdit = (group: Group) => {
    }

    displayDate = (e: ScheduleEntryLike) => format(e.date, 'dd.MM.yyyy')

    displayTime = (e: ScheduleEntryLike) => `${formatTime(e.start, 'HH:mm')} - ${formatTime(e.end, 'HH:mm')}`

    private toCardGroups = (entries: Readonly<ScheduleEntryLike[]>): Card<Group, ScheduleEntryLike>[] => {
        return Object
            .entries(_groupBy(entries, x => x.group.id))
            .map(([_, value]) => {
                const es = value as ScheduleEntryLike[]

                return {
                    value: es[0].group,
                    entries: es.sort((lhs, rhs) => dateOrderingASC(lhs.date, rhs.date))
                }
            })
            .sort((lhs, rhs) => lhs.value.label.localeCompare(rhs.value.label))
    }
}
