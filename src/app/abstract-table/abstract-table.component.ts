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
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel} from '@angular/material/form-field'

export const defaultTableContent = <Model>(model: Readonly<Model>, attr: string): string =>
    propertyOf(model as object, attr)

@Component({
    selector: 'lwm-abstract-table',
    templateUrl: './abstract-table.component.html',
    providers: [germanPaginator],
    imports: [
        MatFormField,
        MatLabel,
        MatInput,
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
    readonly actions = input.required<LWMActionType[]>()
    readonly filterPredicate = input<(data: Model, filter: string) => boolean>()
    readonly rows = input.required<Model[]>()

    readonly pageSizeOptions = [25, 50, 100]

    readonly matSort = viewChild.required(MatSort)
    readonly paginator = viewChild.required(MatPaginator)

    readonly performAction = output<{action: LWMActionType; row: Readonly<Model>}>()
    protected readonly dataSource = new MatTableDataSource<Model>()

    readonly displayedColumns = computed(() => {
        const columns = this.columns().map(_ => _.attr)
        return this.actions().length ? [...columns, 'action'] : columns
    })

    constructor() {
        effect(() => (this.dataSource.data = this.rows()))
        effect(() => {
            this.dataSource.paginator = this.paginator()
            this.dataSource.sort = this.matSort()
            this.dataSource.sortingDataAccessor = (row, attr) => {
                const value: unknown = nestedObjectSortingDataAccessor(row, attr)
                // Objects without an order of their own, such as people, sort as they are shown.
                return typeof value === 'object' && !(value instanceof Date)
                    ? this.tableContent()(row, attr)
                    : (value as string | number)
            }
        })
        effect(() => (this.dataSource.filterPredicate = this.filterPredicate() ?? this.showsText))
    }

    applyFilter(value: string) {
        this.dataSource.filter = value.trim().toLowerCase()
        this.paginator().firstPage()
    }

    onSelect(row: Model) {
        if (this.actions().includes('edit')) this.performAction.emit({action: 'edit', row})
    }

    private readonly showsText = (row: Model, text: string) =>
        this.columns().some(({attr}) => `${this.tableContent()(row, attr)}`.toLowerCase().includes(text))
}
