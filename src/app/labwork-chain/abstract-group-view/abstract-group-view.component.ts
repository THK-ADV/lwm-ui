import {Component, computed, input} from '@angular/core'
import {GroupSummary} from '../../services/schedule-entry.service'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {Card, CardListComponent} from '../../card-list/card-list.component'
import {compareByEnd, TimeRange} from '../../models/time.model'
import {groupBy} from '../../utils/group-by'

export interface ScheduleEntryLike extends TimeRange {
    group: GroupSummary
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

    cardTitle = (group: GroupSummary) => `Gruppe ${group.label}, ${group.size} Mitglieder`

    displayDate = (e: ScheduleEntryLike) => format(e.date, 'dd.MM.yyyy')

    displayTime = (e: ScheduleEntryLike) => `${formatTime(e.start, 'HH:mm')} - ${formatTime(e.end, 'HH:mm')}`

    private toCardGroups = (entries: Readonly<ScheduleEntryLike[]>): Card<GroupSummary, ScheduleEntryLike>[] => {
        const groups = groupBy(entries, entry => entry.group.id)
        return Array.from(groups.values(), rows => ({
            value: rows[0].group,
            entries: rows.sort(compareByEnd)
        })).sort((lhs, rhs) => lhs.value.label.localeCompare(rhs.value.label))
    }
}
