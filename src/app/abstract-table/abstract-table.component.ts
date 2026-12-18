import {Component, computed, effect, input, output, viewChild} from '@angular/core'
import {MatPaginator} from '@angular/material/paginator'
import {MatSort, Sort, MatSortHeader} from '@angular/material/sort'
import {
    MatTableDataSource,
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
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {nestedObjectSortingDataAccessor} from '../utils/sort'
import {propertyOf} from '../utils/functions'
import {TableActionButtonComponent} from '../table-action-button/table-action-button.component'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {germanPaginator} from '../utils/german-paginator'
import {TableFilterComponent} from '../table-filter/table-filter.component'

// renders the model's attribute as is
export const defaultTableContent = <Model>(model: Readonly<Model>, attr: string): string =>
    propertyOf(model as object, attr)

@Component({
    selector: 'lwm-abstract-table',
    templateUrl: './abstract-table.component.html',
    styleUrls: ['./abstract-table.component.scss'],
    providers: [germanPaginator],
    host: {class: 'lwm-sheet'},
    imports: [
        TableFilterComponent,
        MatTable,
        MatSort,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatSortHeader,
        MatCellDef,
        MatCell,
        TableActionButtonComponent,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow,
        MatPaginator
    ]
})
export class AbstractTableComponent<Model> {
    readonly columns = input.required<TableHeaderColumn[]>()
    readonly tableContent = input<(model: Readonly<Model>, attr: string) => string>(defaultTableContent)
    readonly sort = input.required<Sort>()
    readonly canEdit = input.required<boolean>()
    readonly canDelete = input<boolean>()
    readonly filterPredicate = input<(data: Model, filter: string) => boolean>()
    /** Undefined while loading, null if they could not be loaded */
    readonly rows = input.required<Model[] | null | undefined>()

    readonly pageSizeOptions = [25, 50, 100]

    readonly matSort = viewChild.required(MatSort)
    readonly paginator = viewChild.required(MatPaginator)

    readonly editEmitter = output<Readonly<Model>>()
    readonly deleteEmitter = output<Readonly<Model>>()
    protected readonly dataSource = new MatTableDataSource<Model>()

    readonly actions = computed(() => {
        const actions: LWMActionType[] = []
        if (this.canEdit()) actions.push('edit')
        if (this.canDelete()) actions.push('delete')
        return actions
    })

    protected readonly emptyText = computed(() => {
        const rows = this.rows()
        if (rows === undefined) return 'Wird geladen …'
        if (rows === null) return 'Die Einträge konnten nicht geladen werden. Bitte lade die Seite neu.'
        return rows.length ? 'Keine Treffer. Ändere den Suchbegriff.' : 'Noch keine Einträge.'
    })

    readonly displayedColumns = computed(() => {
        const columns = this.columns().map(_ => _.attr)
        return this.actions().length ? [...columns, 'action'] : columns
    })

    constructor() {
        effect(() => (this.dataSource.data = this.rows() ?? []))
        effect(() => {
            this.dataSource.paginator = this.paginator()
            this.dataSource.sort = this.matSort()
            this.dataSource.sortingDataAccessor = nestedObjectSortingDataAccessor
        })
        const defaultFilter = this.dataSource.filterPredicate
        effect(() => (this.dataSource.filterPredicate = this.filterPredicate() ?? defaultFilter))
    }

    applyFilter(value: string) {
        this.dataSource.filter = value.trim().toLowerCase()
        this.paginator().firstPage()
    }

    onSelect(model: Model) {
        if (this.canEdit()) this.editEmitter.emit(model)
    }
}
