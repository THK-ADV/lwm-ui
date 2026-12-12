import {DialogMode} from '../shared-dialogs/dialog.mode'
import {Component, DestroyRef, computed, inject, input} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MatDialog} from '@angular/material/dialog'
import {Sort} from '@angular/material/sort'
import {Observable} from 'rxjs'
import {subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {AlertService} from '../services/alert.service'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {UniqueEntity} from '../models/unique.entity.model'
import {editableRows} from '../abstract-table/editable-rows'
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
    readonly columns = computed(() => this.form().dialog(DialogMode.create).fields.map(({attr, title}) => ({attr, title})))
    readonly deletable = input<Deletable<Model>>()
    readonly rows = editableRows(this.data$)

    readonly actions = computed<ActionType[]>(() => this.form().create ? [{type: 'create', label: undefined}] : [])

    openForm(existing?: Model) {
        const save = openCrudDialog(this.dialog, this.form(), existing)
        save.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(existing ? this.rows.update : this.rows.add)
    }

    onDelete = (model: Model) => {
        const deletable = this.deletable()
        if (!deletable) {
            return
        }

        const dialogRef = DeleteDialogComponent.instance(
            this.dialog,
            {label: deletable.titleForDialog(model), id: model.id}
        )

        subscribeDeleteDialog(
            dialogRef,
            deletable.delete,
            this.rows.remove,
            this.alertService.reportError,
            this.destroyRef
        )
    }
}
