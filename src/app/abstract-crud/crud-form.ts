import {MatDialog} from '@angular/material/dialog'
import {EMPTY, Observable} from 'rxjs'
import {UniqueEntity} from '../models/unique.entity.model'
import {openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {DialogMode} from '../shared-dialogs/dialog.mode'
import {FormPayload} from '../shared-dialogs/forms/form.input'

export interface CrudForm<Protocol, Model extends UniqueEntity> {
    dialog: (mode: DialogMode, existing?: Model) => FormPayload<Protocol>
    create?: (protocol: Protocol) => Observable<Model>
    update: (protocol: Protocol, id: string, existing: Model) => Observable<Model>
}

export function openCrudDialog<P, M extends UniqueEntity>(dialog: MatDialog, form: CrudForm<P, M>, existing?: M) {
    const save = existing ? (protocol: P) => form.update(protocol, existing.id, existing) : form.create
    if (!save) return EMPTY
    return openDialogFromPayload(dialog, form.dialog(existing ? DialogMode.edit : DialogMode.create, existing), save)
}
