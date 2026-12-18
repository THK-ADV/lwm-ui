import {Component, inject} from '@angular/core'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions
} from '@angular/material/dialog'
import {ReactiveFormsModule} from '@angular/forms'
import {DIALOG_WIDTH} from '../dialog-constants'
import {LWMDateAdapter} from '../../utils/lwmdate-adapter'
import {germanDatepicker} from '../../utils/german-datepicker'
import {FormPayload} from '../forms/form.input'
import {AsyncPipe} from '@angular/common'
import {MatButton} from '@angular/material/button'
import {MatSelect} from '@angular/material/select'
import {MatOption} from '@angular/material/core'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatDatepickerInput, MatDatepickerToggle, MatDatepicker} from '@angular/material/datepicker'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatSuffix, MatError} from '@angular/material/form-field'
import {MatSlideToggle} from '@angular/material/slide-toggle'

@Component({
    selector: 'app-create-update-dialog',
    templateUrl: './create-update-dialog.component.html',
    styleUrls: ['./create-update-dialog.component.scss'],
    providers: [LWMDateAdapter.defaultProviders(), germanDatepicker],
    imports: [
        MatDialogTitle,
        ReactiveFormsModule,
        MatDialogContent,
        MatSlideToggle,
        MatFormField,
        MatLabel,
        MatInput,
        MatDatepickerInput,
        MatDatepickerToggle,
        MatSuffix,
        MatDatepicker,
        MatAutocompleteTrigger,
        MatAutocomplete,
        MatOption,
        MatSelect,
        MatError,
        MatDialogActions,
        MatButton,
        AsyncPipe
    ]
})
export class CreateUpdateDialogComponent<Protocol> {
    private readonly dialogRef = inject<MatDialogRef<CreateUpdateDialogComponent<Protocol>, Protocol>>(MatDialogRef)
    readonly payload = inject<FormPayload<Protocol>>(MAT_DIALOG_DATA)

    readonly formGroup = this.payload.formGroup
    readonly fields = this.payload.fields.map(field => {
        if (field.type !== 'options') return field
        const option = field.option(field.attr)
        field.control.setValidators(option.validator)
        field.control.updateValueAndValidity()
        option.onInit(this.formGroup)
        return {...field, option}
    })

    static instance<Protocol>(
        dialog: MatDialog,
        payload: FormPayload<Protocol>
    ): MatDialogRef<CreateUpdateDialogComponent<Protocol>, Protocol> {
        return dialog.open<CreateUpdateDialogComponent<Protocol>, FormPayload<Protocol>, Protocol>(
            CreateUpdateDialogComponent,
            {
                width: DIALOG_WIDTH,
                data: payload
            }
        )
    }

    onCancel() {
        this.dialogRef.close()
    }

    onSubmit() {
        if (this.formGroup.valid) this.dialogRef.close(this.payload.makeProtocol())
    }
}
