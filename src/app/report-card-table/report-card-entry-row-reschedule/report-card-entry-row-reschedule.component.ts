import {Component, computed, input} from '@angular/core'
import {ReportCardEntry} from '../../models/report-card-entry.model'
import {ReportCardRescheduledAtom} from '../../models/report-card-rescheduled.model'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {MatIcon} from '@angular/material/icon'

@Component({
    selector: 'lwm-report-card-entry-row-reschedule',
    templateUrl: './report-card-entry-row-reschedule.component.html',
    styleUrls: ['./report-card-entry-row-reschedule.component.scss'],
    imports: [MatIcon]
})
export class ReportCardEntryRowRescheduleComponent {
    readonly entry = input.required<Readonly<ReportCardEntry>>()
    readonly reschedules = input.required<readonly ReportCardRescheduledAtom[]>()
    readonly column = input.required<string>()

    readonly content = computed(() => {
        const entry = this.entry()
        switch (this.column()) {
            case 'assignmentIndex':
                return entry.assignmentIndex + 1
            case 'label':
                return entry.label
            default:
                return this.slotContent(entry)
        }
    })

    slotContent(slot: ReportCardEntry | ReportCardRescheduledAtom) {
        switch (this.column()) {
            case 'date':
                return format(slot.date, 'dd.MM.yyyy')
            case 'start':
                return formatTime(slot.start, 'HH:mm')
            case 'end':
                return formatTime(slot.end, 'HH:mm')
            case 'room.label':
                return slot.room.label
        }
    }
}
