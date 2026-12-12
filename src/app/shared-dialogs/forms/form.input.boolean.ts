import {Validators} from '@angular/forms'
import {FormInputData} from './form.input'

export class FormInputBoolean implements FormInputData<boolean> {
    readonly type = 'boolean'
    readonly validator = Validators.required

    constructor(readonly value: boolean) {}
}
