import {Component, inject} from '@angular/core'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {FormControl, FormGroup, ValidatorFn, ReactiveFormsModule} from '@angular/forms'
import {DIALOG_WIDTH} from '../dialog-constants'
import {LWMDateAdapter} from '../../utils/lwmdate-adapter'
import {invalidLocalTimeKey} from '../../utils/form.validator'
import {FormDataStringType, FormDataType, FormInput} from '../forms/form.input'
import {AsyncPipe} from '@angular/common'
import {MatButton} from '@angular/material/button'
import {MatSelect} from '@angular/material/select'
import {MatOption} from '@angular/material/core'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatDatepickerInput, MatDatepickerToggle, MatDatepicker} from '@angular/material/datepicker'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatSuffix, MatError} from '@angular/material/form-field'
import {MatSlideToggle} from '@angular/material/slide-toggle'

export interface FormOutputData {
    attr: string
    value: FormDataType
}

export interface FormPayload<Protocol> {
    headerTitle: string,
    submitTitle: string,
    data: FormInput[],
    makeProtocol: (formOutputData: FormOutputData[]) => Protocol
    validator?: ValidatorFn
}

@Component({
    selector: 'app-create-update-dialog',
    templateUrl: './create-update-dialog.component.html',
    styleUrls: ['./create-update-dialog.component.scss'],
    providers: LWMDateAdapter.defaultProviders(),
    imports: [MatDialogTitle, ReactiveFormsModule, MatDialogContent, MatSlideToggle, MatFormField, MatLabel, MatInput, MatDatepickerInput, MatDatepickerToggle, MatSuffix, MatDatepicker, MatAutocompleteTrigger, MatAutocomplete, MatOption, MatSelect, MatError, MatDialogActions, MatButton, AsyncPipe]
})
export class CreateUpdateDialogComponent<Protocol> {
    private readonly dialogRef = inject<MatDialogRef<CreateUpdateDialogComponent<Protocol>, Protocol>>(MatDialogRef)
    readonly payload = inject<FormPayload<Protocol>>(MAT_DIALOG_DATA)

    readonly formGroup: FormGroup
    readonly invalidTime = invalidLocalTimeKey

    static instance<Protocol>(
        dialog: MatDialog,
        payload: FormPayload<Protocol>
    ): MatDialogRef<CreateUpdateDialogComponent<Protocol>, Protocol> {
        return dialog.open<CreateUpdateDialogComponent<Protocol>, FormPayload<Protocol>, Protocol>(CreateUpdateDialogComponent, {
            width: DIALOG_WIDTH,
            data: payload
        })
    }

    constructor() {
        const controls: Record<string, FormControl> = {}
        for (const field of this.payload.data) {
            controls[field.formControlName] = new FormControl(
                {value: field.data.value, disabled: field.isDisabled}, field.data.validator
            )
        }
        this.formGroup = new FormGroup(controls, this.payload.validator)
        for (const {data} of this.payload.data) {
            if (data.type === 'options') data.onInit(this.formGroup)
        }
    }

    onCancel() {
        this.dialogRef.close()
    }

    onSubmit() {
        if (!this.formGroup.valid) return

        // Fixed fields may display labels instead of IDs. The payload supplies their original values.
        const output = this.payload.data.filter(field => !field.isDisabled).map(({formControlName, data}) => ({
            attr: formControlName,
            value: this.convertToType(data.type, this.formGroup.controls[formControlName].value)
        }))
        this.dialogRef.close(this.payload.makeProtocol(output))
    }

    private convertToType(type: FormDataStringType, value: any): FormDataType {
        switch (type) {
            case 'number': return Number(value)
            case 'boolean': return Boolean(value)
            case 'options': return String(value.id)
            case 'date': return new Date(String(value))
            case 'time': return String(value).split(':').map(s => s.length === 1 ? '0' + s : s).join(':')
            default: return String(value)
        }
    }
}
