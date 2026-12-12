import {Validators} from '@angular/forms'
import {FormInputData} from './form.input'

export class FormInputSelect implements FormInputData<string> {
    readonly type = 'select'
    readonly validator = Validators.required

    constructor(readonly value: string, readonly allValues: readonly string[]) {}
}
