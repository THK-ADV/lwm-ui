import {Component, DestroyRef, computed, inject, input, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MatDialog} from '@angular/material/dialog'
import {Sort} from '@angular/material/sort'
import {Observable} from 'rxjs'
import {subscribe} from '../utils/functions'
import {subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {AlertService} from '../services/alert.service'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {UniqueEntity} from '../models/unique.entity.model'
import {addToDataSource, removeFromDataSource, updateDataSource} from '../shared-dialogs/dataSource.update'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {AbstractTableComponent, defaultTableContent} from '../abstract-table/abstract-table.component'
import {CrudForm, openCrudDialog} from './crud-form'

export interface TableHeaderColumn {
    attr: string
    title: string
}

export interface Deletable<Model extends UniqueEntity> {
    titleForDialog: (m: Model) => string
    delete: (id: string) => Observable<Model>
}

@Component({
    selector: 'lwm-abstract-crud',
    templateUrl: './abstract-crud.component.html',
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class AbstractCrudComponent<Protocol, Model extends UniqueEntity> {
    private readonly dialog = inject(MatDialog)
    private readonly alertService = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    readonly headerTitle = input.required<string>()
    readonly tableContent = input<(model: Readonly<Model>, attr: string) => string>(defaultTableContent)
    readonly data$ = input.required<Observable<Model[]>>()
    readonly sort = input.required<Sort>()
    readonly form = input.required<CrudForm<Protocol, Model>>()
    readonly deletable = input<Deletable<Model>>()
    private readonly table = viewChild.required<AbstractTableComponent<Model>>(AbstractTableComponent)

    readonly actions = computed<ActionType[]>(() => this.form().create ? [{type: 'create', label: undefined}] : [])

    openForm(existing?: Model) {
        const dataSource = this.table().dataSource
        const save = openCrudDialog(this.dialog, this.form(), existing)
        subscribe(save.pipe(takeUntilDestroyed(this.destroyRef)), saved => {
            if (existing) {
                updateDataSource(dataSource, this.alertService)(saved, (a, b) => a.id === b.id)
            } else {
                addToDataSource(dataSource, this.alertService)(saved)
            }
        })
    }

    onDelete = (model: Model) => {
        const deletable = this.deletable()
        if (!deletable) {
            return
        }

        const updateUI = (m: Model) =>
            removeFromDataSource(this.table().dataSource, this.alertService)(_ => _.id === m.id)

        const dialogRef = DeleteDialogComponent.instance(
            this.dialog,
            {label: deletable.titleForDialog(model), id: model.id}
        )

        subscribeDeleteDialog(
            dialogRef,
            deletable.delete,
            updateUI,
            this.alertService.reportError,
            this.destroyRef
        )
    }
}
