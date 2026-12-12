import {Component, computed, input} from '@angular/core'
import {Group} from '../../models/group.model'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {Card, CardListComponent} from '../../card-list/card-list.component'
import {TimeRange} from '../../models/time.model'
import {groupBy} from '../../utils/group-by'
import {dateOrderingASC} from '../../utils/functions'

export interface ScheduleEntryLike extends TimeRange {
    group: Group
}

@Component({
    selector: 'lwm-abstract-group-view',
    templateUrl: './abstract-group-view.component.html',
    styleUrls: ['./abstract-group-view.component.scss'],
    imports: [CardListComponent]
})
export class AbstractGroupViewComponent {

    readonly entries = input.required<Readonly<ScheduleEntryLike[]>>()

    readonly groups = computed(() => this.toCardGroups(this.entries()))

    cardTitle = (group: Group) => `${group.label} - ${group.members.length} Teilnehmer`

    displayDate = (e: ScheduleEntryLike) => format(e.date, 'dd.MM.yyyy')

    displayTime = (e: ScheduleEntryLike) => `${formatTime(e.start, 'HH:mm')} - ${formatTime(e.end, 'HH:mm')}`

    private toCardGroups = (entries: Readonly<ScheduleEntryLike[]>): Card<Group, ScheduleEntryLike>[] => {
        const groups = groupBy(entries, entry => entry.group.id)
        return Array.from(groups.values(), rows => ({
            value: rows[0].group,
            entries: rows.sort((a, b) => dateOrderingASC(a.date, b.date))
        })).sort((lhs, rhs) => lhs.value.label.localeCompare(rhs.value.label))
    }
}
