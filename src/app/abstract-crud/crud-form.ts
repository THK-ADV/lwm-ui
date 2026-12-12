import {ValidatorFn} from '@angular/forms'
import {MatDialog} from '@angular/material/dialog'
import {EMPTY, Observable} from 'rxjs'
import {UniqueEntity} from '../models/unique.entity.model'
import {FormOutputData} from '../shared-dialogs/create-update/create-update-dialog.component'
import {openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../shared-dialogs/dialog.mode'
import {AnyFormInputData} from '../shared-dialogs/forms/form.input'

interface CrudField<Model> {
    attr: keyof Model & string
    title: string
    fixedOnEdit?: boolean
    input: (existing?: Model) => AnyFormInputData
}

export interface CrudForm<Protocol, Model extends UniqueEntity> {
    title: string
    fields: CrudField<Model>[]
    validator?: ValidatorFn
    makeProtocol: (output: FormOutputData[], existing?: Model) => Protocol
    create?: (protocol: Protocol) => Observable<Model>
    update: (protocol: Protocol, id: string) => Observable<Model>
}

export function openCrudDialog<P, M extends UniqueEntity>(dialog: MatDialog, form: CrudForm<P, M>, existing?: M) {
    const save = existing ? (protocol: P) => form.update(protocol, existing.id) : form.create
    if (!save) return EMPTY

    const mode = existing ? DialogMode.edit : DialogMode.create
    return openDialogFromPayload(dialog, {
        headerTitle: dialogTitle(mode, form.title),
        submitTitle: dialogSubmitTitle(mode),
        data: form.fields.map(field => ({
            formControlName: field.attr,
            displayTitle: field.title,
            isDisabled: !!existing && !!field.fixedOnEdit,
            data: field.input(existing)
        })),
        validator: form.validator,
        makeProtocol: output => form.makeProtocol(output, existing)
    }, save)
}
