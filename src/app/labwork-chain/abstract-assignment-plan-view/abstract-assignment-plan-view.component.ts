import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core'
import {LabworkAtom} from '../../models/labwork.model'
import {AssignmentEntry, AssignmentEntryType, sortedByEntryTypes} from '../../models/assignment-plan.model'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {LWMActionType} from '../../table-action-button/lwm-actions'
import {foldUndefined} from '../../utils/functions'
import {TableHeaderColumn} from '../../abstract-crud/abstract-crud.component'
import {ActionType, AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'
import {MatChipSet, MatChip} from '@angular/material/chips'

@Component({
    selector: 'lwm-abstract-assignment-plan-view',
    templateUrl: './abstract-assignment-plan-view.component.html',
    styleUrls: ['./abstract-assignment-plan-view.component.scss'],
    standalone: true,
    imports: [AbstractHeaderComponent, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatChipSet, MatChip, MatButton, MatTooltip, MatIcon, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow]
})
export class AbstractAssignmentPlanViewComponent implements OnInit {

    @Input() labwork: Readonly<LabworkAtom>
    @Input() canCreate: LWMActionType | undefined
    @Input() canDelete: boolean
    @Input() canEdit: boolean

    @Input() set assignmentEntries(xs: Readonly<AssignmentEntry[]>) {
        this.dataSource.data = [...xs].sort((lhs, rhs) => lhs.index - rhs.index)
    }

    @Output() createEmitter: EventEmitter<void>
    @Output() deleteEmitter: EventEmitter<AssignmentEntry>
    @Output() updateEmitter: EventEmitter<AssignmentEntry>

    headerTitle: String
    dataSource = new MatTableDataSource<AssignmentEntry>()

    readonly displayedColumns: string[]
    readonly columns: TableHeaderColumn[]

    constructor() {
        this.columns = [
            {title: 'Termin', attr: 'index'},
            {title: 'Bezeichnung', attr: 'label'},
            {title: 'Abnahmearten', attr: 'entryTypes'},
            {title: 'Folgetermin', attr: 'duration'},
        ]

        this.createEmitter = new EventEmitter<void>()
        this.deleteEmitter = new EventEmitter<AssignmentEntry>()
        this.updateEmitter = new EventEmitter<AssignmentEntry>()
        this.displayedColumns = this.columns.map(c => c.attr).concat('action') // TODO add permission check
    }

    ngOnInit() {
        console.log('plan component loaded')

        this.headerTitle = `${this.canEdit ? 'Ablaufplanbearbeitung' : 'Ablaufplan'} für ${this.labwork.label}`
    }

    canCreateF = (): ActionType[] =>
        foldUndefined(this.canCreate, x => [{type: x, label: undefined}], () => [])

    displayedEntryTypes = (entry: AssignmentEntry): AssignmentEntryType[] =>
        sortedByEntryTypes(entry).types

    onSelect = (entry: AssignmentEntry) => {
        if (this.canEdit) {
            this.updateEmitter.emit(entry)
        }
    }

    onDelete = (entry: AssignmentEntry) => {
        this.deleteEmitter.emit(entry)
    }

    onEdit = (entry: AssignmentEntry) => {
        this.updateEmitter.emit(entry)
    }

    onCreate = () => {
        this.createEmitter.emit()
    }
}
