import {Component, computed, inject} from '@angular/core'
import {rxResource, toSignal} from '@angular/core/rxjs-interop'
import {ActivatedRoute} from '@angular/router'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'
import {forkJoin, map} from 'rxjs'
import {ReportCardEntryAtom} from '../../../models/report-card-entry.model'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {distinctEntryTypeColumns} from '../../../report-card-table/report-card-table-utils'
import {format, formatTime} from '../../../utils/lwmdate-adapter'
import {ReportCardTableEntry, ReportCardTableModel, ReportCardTableComponent} from '../../../report-card-table/report-card-table.component'
import {dateOrderingASC, propertyOf} from '../../../utils/functions'
import {AnnotationService} from '../../../services/annotation.service'
import {AnnotationAtom} from '../../../models/annotation'
import {groupBy} from '../../../utils/group-by'
import {fullUserName} from '../../../utils/component.utils'
import {RescheduleService} from '../../../services/reschedule.service'
import {AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-student-report-card',
    templateUrl: './student-report-card.component.html',
    styleUrls: ['./student-report-card.component.scss'],
    imports: [AbstractHeaderComponent, ReportCardTableComponent, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow]
})
export class StudentReportCardComponent {
    private readonly route = inject(ActivatedRoute)
    private readonly reportCardEntryService = inject(ReportCardEntryService)
    private readonly annotationService = inject(AnnotationService)
    private readonly rescheduledService = inject(RescheduleService)

    private readonly params = toSignal(this.route.paramMap, {requireSync: true})
    readonly cards = rxResource({
        params: this.params,
        stream: ({params}) => this.reportCardEntryService.fromStudent(params.get('sid')!, params.get('lid')!)
    })
    readonly entries = computed(() => {
        if (!this.cards.hasValue() || !this.cards.value().length) return undefined
        return [...this.cards.value()].sort((a, b) => a.assignmentIndex - b.assignmentIndex)
    })

    readonly table = rxResource({
        params: this.entries,
        stream: ({params: entries}) => forkJoin(entries.map(entry =>
            this.rescheduledService.all(entry.id).pipe(map(reschedules => ({entry, reschedules, annotationCount: 0})))
        )).pipe(map(rows => this.tableModel(rows)))
    })

    private tableModel(rows: ReportCardTableEntry[]): ReportCardTableModel {
        return {
            dataSource: new MatTableDataSource(rows),
            columns: [
                {attr: 'assignmentIndex', title: '#'},
                {attr: 'date', title: 'Datum'},
                {attr: 'start', title: 'Start'},
                {attr: 'end', title: 'Ende'},
                {attr: 'room.label', title: 'Raum'},
                {attr: 'label', title: 'Bezeichnung'},
                ...distinctEntryTypeColumns(rows.flatMap(row => row.entry.entryTypes))
            ]
        }
    }

    readonly displayedColumns = ['index', 'label', 'content']
    readonly annotations = rxResource({
        params: this.entries,
        stream: ({params: entries}) => this.annotationService.getForStudent(entries[0].labwork.id).pipe(
            map(annotations => this.annotationRows(entries, annotations))
        )
    })

    private annotationRows(entries: ReportCardEntryAtom[], annotations: AnnotationAtom[]) {
        const byEntry = groupBy(annotations, a => a.reportCardEntry)
        return entries.filter(e => byEntry.has(e.id)).map(entry => ({
            index: entry.assignmentIndex + 1,
            label: entry.label,
            content: byEntry.get(entry.id)!
                .sort((a, b) => dateOrderingASC(a.lastModified, b.lastModified))
                .map(a => `${format(a.lastModified, 'dd.MM.yyyy - HH:mm')}: ${a.message} (${fullUserName(a.author)})`)
        }))
    }

    tableContentFor = (e: ReportCardEntryAtom, attr: string) => {
        switch (attr) {
            case 'date':
                return format(e.date, 'dd.MM.yyyy')
            case 'start':
                return formatTime(e.start, 'HH:mm')
            case 'end':
                return formatTime(e.end, 'HH:mm')
            case 'assignmentIndex':
                return e.assignmentIndex + 1
            case 'room.label':
                return e.room.label
            default:
                return propertyOf(e, attr)
        }
    }
}
