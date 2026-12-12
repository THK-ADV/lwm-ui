import {Component, computed, input, output} from '@angular/core'
import {LabworkAtom} from '../../models/labwork.model'
import {AssignmentEntry, sortedByEntryTypes} from '../../models/assignment-plan.model'
import {MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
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
    imports: [AbstractHeaderComponent, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatChipSet, MatChip, MatButton, MatTooltip, MatIcon, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow]
})
export class AbstractAssignmentPlanViewComponent {

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly canEdit = input<boolean>()

    readonly assignmentEntries = input.required<Readonly<AssignmentEntry[]>>()

    readonly createEmitter = output<void>()
    readonly deleteEmitter = output<AssignmentEntry>()
    readonly updateEmitter = output<AssignmentEntry>()

    readonly headerTitle = computed(() =>
        `${this.canEdit() ? 'Ablaufplanbearbeitung' : 'Ablaufplan'} für ${this.labwork().label}`
    )
    readonly actions = computed<ActionType[]>(() => this.canEdit() ? [{type: 'create', label: undefined}] : [])
    readonly columns: TableHeaderColumn[] = [
        {title: 'Termin', attr: 'index'},
        {title: 'Bezeichnung', attr: 'label'},
        {title: 'Abnahmearten', attr: 'entryTypes'},
        {title: 'Folgetermin', attr: 'duration'}
    ]
    readonly displayedColumns = [...this.columns.map(c => c.attr), 'action']
    readonly rows = computed(() => this.assignmentEntries().map(sortedByEntryTypes).sort((a, b) => a.index - b.index))

    onSelect(entry: AssignmentEntry) {
        if (this.canEdit()) this.updateEmitter.emit(entry)
    }
}
