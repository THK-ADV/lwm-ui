import {MatButton} from '@angular/material/button'
import {Component, computed, inject} from '@angular/core'
import {rxResource, toSignal} from '@angular/core/rxjs-interop'
import {ActivatedRoute} from '@angular/router'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'
import {
    MatTable,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow
} from '@angular/material/table'
import {reportCardTable} from '../../../report-card-table/report-card-table-utils'
import {format} from '../../../utils/lwmdate-adapter'
import {ReportCardTableComponent} from '../../../report-card-table/report-card-table.component'
import {fullUserName} from '../../../utils/component.utils'
import {AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-student-report-card',
    templateUrl: './student-report-card.component.html',
    styleUrls: ['./student-report-card.component.scss'],
    imports: [
        AbstractHeaderComponent,
        ReportCardTableComponent,
        MatButton,
        MatTable,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatCellDef,
        MatCell,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow
    ]
})
export class StudentReportCardComponent {
    private readonly service = inject(ReportCardEntryService)
    private readonly params = toSignal(inject(ActivatedRoute).paramMap, {requireSync: true})

    readonly card = rxResource({
        params: () => this.params().get('lid') ?? undefined,
        stream: ({params: labwork}) => this.service.own(labwork)
    })
    readonly rows = computed(() => (this.card.hasValue() ? this.card.value() : []))
    readonly table = computed(() =>
        reportCardTable(this.rows().map(({entry, reschedules}) => ({entry, reschedules, annotationCount: 0})))
    )

    readonly displayedColumns = ['index', 'label', 'content']
    readonly annotations = computed(() =>
        this.rows()
            .filter(({annotations}) => annotations.length)
            .map(({entry, annotations}) => ({
                index: entry.assignmentIndex + 1,
                label: entry.label,
                content: annotations.map(
                    a => `${format(a.lastModified, 'dd.MM.yyyy - HH:mm')}: ${a.message} (${fullUserName(a.author)})`
                )
            }))
    )
}
