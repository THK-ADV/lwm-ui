import {Validators} from '@angular/forms'
import {FormInputData} from './form.input'

export class FormInputDate implements FormInputData<Date | string> {
    readonly type = 'date'
    readonly validator = Validators.required

    constructor(readonly value: Date | string) {}
}
