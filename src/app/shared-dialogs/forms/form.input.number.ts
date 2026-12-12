import {Validators} from '@angular/forms'
import {FormInputData} from './form.input'

export class FormInputNumber implements FormInputData<number> {
    readonly type = 'number'
    readonly validator = [Validators.required, Validators.min(0)]

    constructor(readonly value: number) {}
}
