import {Validators} from '@angular/forms'
import {FormInputData} from './form.input'

export class FormInputString implements FormInputData<string> {
    readonly type = 'text'
    readonly validator = Validators.required

    constructor(readonly value: string) {}
}

export class FormInputTextArea implements FormInputData<string> {
    readonly type = 'textArea'
    readonly validator = Validators.required

    constructor(readonly value: string) {}
}
