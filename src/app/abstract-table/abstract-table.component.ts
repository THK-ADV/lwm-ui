import {Component, DestroyRef, OnInit, computed, inject, input, output, viewChild, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop'
import {Observable, Subscription} from 'rxjs'
import {MatPaginator} from '@angular/material/paginator'
import {MatSort, Sort, MatSortHeader} from '@angular/material/sort'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {nestedObjectSortingDataAccessor} from '../utils/sort'
import {mapUndefined, propertyOf, subscribe} from '../utils/functions'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel} from '@angular/material/form-field'

// renders the model's attribute as is
export const defaultTableContent = <Model>(model: Readonly<Model>, attr: string): string =>
    propertyOf(model as object, attr)

@Component({
    selector: 'lwm-abstract-table',
    templateUrl: './abstract-table.component.html',
    styleUrls: ['./abstract-table.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatFormField, MatLabel, MatInput, MatTable, MatSort, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatSortHeader, MatCellDef, MatCell, MatButton, MatTooltip, MatIcon, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, MatPaginator]
})
export class AbstractTableComponent<Model> implements OnInit {

    readonly columns = input.required<TableHeaderColumn[]>()
    readonly tableContent = input<(model: Readonly<Model>, attr: string) => string>(defaultTableContent)
    readonly sort = input.required<Sort>()
    readonly canEdit = input.required<boolean>()
    readonly canDelete = input<boolean>()
    readonly filterPredicate = input<(data: Model, filter: string) => boolean>()
    readonly data$ = input.required<Observable<Model[]>>()

    readonly pageSizeOptions = [25, 50, 100]

    readonly matSort = viewChild.required(MatSort)
    readonly paginator = viewChild.required(MatPaginator)

    readonly editEmitter = output<Readonly<Model>>()
    readonly deleteEmitter = output<Readonly<Model>>()
    // i don't like it that we expose internal details like the DataSource
    // to all users of this component. but the components need to update the
    // data source somehow. maybe this could be a function which takes the
    // current data of the data source and returns new data instead
    readonly dataSourceEmitter = output<MatTableDataSource<Model>>()

    dataSource = new MatTableDataSource<Model>()

    readonly displayedColumns = computed(() => {
        const columns = this.columns().map(_ => _.attr)
        return this.canDelete() || this.canEdit() ? [...columns, 'action'] : columns
    })

    private dataSub?: Subscription

    constructor() {
        const destroyRef = inject(DestroyRef)
        // subscribes to the latest data stream and unsubscribes from the previous one. each stream gets
        // its own subscription, so a failing request must not end the table's subscription to later streams
        toObservable(this.data$).pipe(takeUntilDestroyed(destroyRef)).subscribe(data$ => {
            this.dataSub?.unsubscribe()
            this.dataSub = subscribe(data$.pipe(takeUntilDestroyed(destroyRef)), data => {
                this.dataSource.data = data
                this.sortDataSource()
            })
        })
    }

    ngOnInit(): void {
        this.setupDataSource()
        this.dataSourceEmitter.emit(this.dataSource)
    }

    private setupDataSource = () => {
        this.dataSource.paginator = this.paginator()
        this.dataSource.sort = this.matSort()
        this.dataSource.sortingDataAccessor = nestedObjectSortingDataAccessor
        mapUndefined(this.filterPredicate(), p => this.dataSource.filterPredicate = p)
    }

    applyFilter = (filterValue: string) =>
        this.dataSource.filter = filterValue.trim().toLowerCase() // TODO override this.dataSource.filterPredicate if needed

    onEdit = (model: Model) =>
        this.editEmitter.emit(model)

    onDelete = (model: Model) => {
        this.deleteEmitter.emit(model)
    }

    onSelect = (model: Model) => {
        if (this.canEdit()) {
            this.onEdit(model)
        }
    }

    private sortDataSource = () =>
        mapUndefined(this.sort(), s => {
            const matSort = this.matSort()
            matSort.active = s.active
            matSort.direction = s.direction
            matSort.sortChange.emit(s)
        })

}
