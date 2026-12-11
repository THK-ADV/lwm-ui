import {Component, OnInit, computed, effect, input, output, ChangeDetectionStrategy} from '@angular/core'
import {LabworkAtom} from '../../models/labwork.model'
import {TimetableAtom} from '../../models/timetable'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {Blacklist} from '../../models/blacklist.model'
import {deleteAction, editAction, LWMAction, LWMActionType} from '../../table-action-button/lwm-actions'
import {dateOrderingASC, foldUndefined} from '../../utils/functions'
import {TableHeaderColumn} from '../../abstract-crud/abstract-crud.component'
import {formatBlacklistTableEntry, localBlacklistsColumns} from '../../blacklist/blacklist-view-model'
import {TableActionButtonComponent} from '../../table-action-button/table-action-button.component'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-abstract-blacklist-timetable-view',
    templateUrl: './abstract-blacklist-timetable-view.component.html',
    styleUrls: ['./abstract-blacklist-timetable-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, TableActionButtonComponent, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow]
})
export class AbstractBlacklistTimetableViewComponent implements OnInit {

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly canCreate = input<LWMActionType>()
    readonly canEdit = input<boolean>()
    readonly canDelete = input<boolean>()

    readonly timetable = input.required<Readonly<TimetableAtom>>()

    readonly createEmitter = output<void>()
    readonly deleteEmitter = output<Blacklist>()
    readonly updateEmitter = output<Blacklist>()

    readonly headerTitle = computed(() =>
        `${this.canEdit() ? 'Bearbeitung geblockter' : 'Geblockte'}  Tage für ${this.labwork().label}`
    )
    dataSource = new MatTableDataSource<Blacklist>()

    readonly displayedColumns: string[]
    readonly columns: TableHeaderColumn[]
    // TODO permission
    readonly actions = computed<LWMAction[]>(() => {
        const actions: LWMAction[] = []

        if (this.canEdit()) {
            actions.push(editAction())
        }

        if (this.canDelete()) {
            actions.push(deleteAction())
        }

        return actions
    })
    private readonly prepareTableContent = formatBlacklistTableEntry // TODO apply this pattern everywhere

    constructor() {

        this.columns = localBlacklistsColumns()
        this.displayedColumns = this.columns.map(c => c.attr).concat('action') // TODO add permission check

        effect(() => {
            this.dataSource.data = [...this.timetable().localBlacklist]
                .sort((lhs, rhs) => dateOrderingASC(lhs.date, rhs.date))
        })
    }

    ngOnInit() {
        console.log('timetable blacklist component loaded')
    }

    canCreateF = () =>
        foldUndefined(this.canCreate(), x => [{type: x, label: undefined}], () => [])

    onCreate = () => this.createEmitter.emit()

    onSelect = (blacklist: Blacklist) => {
        if (this.canEdit()) {
            this.updateEmitter.emit(blacklist)
        }
    }

    performAction = (action: LWMActionType, blacklist: Blacklist) => {
        switch (action) {
            case 'edit':
                this.updateEmitter.emit(blacklist)
                break
            case 'delete':
                this.deleteEmitter.emit(blacklist)
                break
            default:
                break
        }
    }
}
