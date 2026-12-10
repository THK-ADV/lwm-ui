import {Component, computed, input} from '@angular/core'
import {ReportCardEntryAtom} from '../../models/report-card-entry.model'
import {ReportCardRescheduledAtom} from '../../models/report-card-rescheduled.model'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {dateOrderingASC, isEmpty} from '../../utils/functions'
import {MatIcon} from '@angular/material/icon'

export type ReportCardEntryRowRescheduleModel = [ReportCardEntryAtom, ReportCardRescheduledAtom[]]

@Component({
    selector: 'lwm-report-card-entry-row-reschedule',
    templateUrl: './report-card-entry-row-reschedule.component.html',
    styleUrls: ['./report-card-entry-row-reschedule.component.scss'],
    imports: [MatIcon]
})
export class ReportCardEntryRowRescheduleComponent {

    readonly entry = input.required<ReportCardEntryRowRescheduleModel>()
    readonly column = input.required<string>()
    readonly tableContentFor = input.required<(e: Readonly<ReportCardEntryAtom>, attr: string) => string>()

    readonly reportCardEntry = computed<Readonly<ReportCardEntryAtom>>(() => this.entry()[0])
    readonly reschedules = computed<Readonly<ReportCardRescheduledAtom[]>>(() =>
        [...this.entry()[1]].sort((a, b) => dateOrderingASC(a.lastModified, b.lastModified))
    )
    readonly isRescheduled = computed(() => !isEmpty(this.reschedules()))
    readonly renderMultipleReschedules = computed(() => this.reschedules().length > 1)

    readonly attrsAffectedByReschedule = [
        'date', 'start', 'end', 'room.label', 'label', 'assignmentIndex'
    ]

    readonly indexAttr = 'assignmentIndex'
    readonly rescheduleReasonAttr = 'label'

    isAffectedByRescheduled = (attr: string): boolean =>
        this.attrsAffectedByReschedule.includes(attr)

    rescheduledContentFor = (e: ReportCardRescheduledAtom, attr: string) => {
        switch (attr) {
            case 'date':
                return format(e.date, 'dd.MM.yyyy')
            case 'start':
                return formatTime(e.start, 'HH:mm')
            case 'end':
                return formatTime(e.end, 'HH:mm')
            case 'room.label':
                return e.room.label
            case 'label':
                return e.reason ?? 'Kein Grund angegeben'
            default:
                return ''
        }
    }

}
