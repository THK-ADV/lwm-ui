import {DialogMode} from '../shared-dialogs/dialog.mode'
import {Component, DestroyRef, computed, inject, input} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MatDialog} from '@angular/material/dialog'
import {Sort} from '@angular/material/sort'
import {Observable} from 'rxjs'
import {UniqueEntity} from '../models/unique.entity.model'
import {editableRows} from '../abstract-table/editable-rows'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {AbstractTableComponent, defaultTableContent} from '../abstract-table/abstract-table.component'
import {CrudForm, openCrudDialog} from './crud-form'

export interface TableHeaderColumn {
    attr: string
    title: string
}

@Component({
    selector: 'lwm-abstract-crud',
    templateUrl: './abstract-crud.component.html',
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class AbstractCrudComponent<Protocol, Model extends UniqueEntity> {
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    readonly headerTitle = input.required<string>()
    readonly tableContent = input<(model: Readonly<Model>, attr: string) => string>(defaultTableContent)
    readonly data$ = input.required<Observable<Model[]>>()
    readonly sort = input.required<Sort>()
    readonly form = input.required<CrudForm<Protocol, Model>>()
    readonly columns = computed(() =>
        this.form()
            .dialog(DialogMode.create)
            .fields.map(({attr, title}) => ({attr, title}))
    )
    readonly rows = editableRows(this.data$)

    readonly actions = computed<LWMActionType[]>(() => (this.form().create ? ['create'] : []))

    openForm(existing?: Model) {
        const save = openCrudDialog(this.dialog, this.form(), existing)
        save.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(existing ? this.rows.update : this.rows.add)
    }
}
