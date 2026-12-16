import {ReportCardRescheduledAtom} from '../models/report-card-rescheduled.model'
import {ManagedReportCardEntry, ReportCardEntry, ReportCardEntryType} from '../models/report-card-entry.model'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {EntryType, entryTypeSortingF} from '../models/assignment-plan.model'

export const distinctEntryTypeColumns = (types: ReportCardEntryType[]): TableHeaderColumn[] => {
    return Array.from(new Set<EntryType>(types.map(_ => _.entryType)))
        .sort(entryTypeSortingF)
        .map(x => ({attr: x, title: x}))
}

export interface ReportCardTableEntry {
    entry: ReportCardEntry | ManagedReportCardEntry
    reschedules: ReportCardRescheduledAtom[]
    annotationCount: number
}

export interface ReportCardTableModel {
    rows: ReportCardTableEntry[]
    columns: TableHeaderColumn[]
}

export const byModificationDate = (a: ReportCardRescheduledAtom, b: ReportCardRescheduledAtom) =>
    a.lastModified.getTime() - b.lastModified.getTime()

export function reportCardTable(rows: ReportCardTableEntry[]): ReportCardTableModel {
    const data = rows.map(row =>
        row.reschedules.length < 2
            ? row
            : {
                  ...row,
                  reschedules: [...row.reschedules].sort(byModificationDate)
              }
    )
    return {
        rows: data,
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
