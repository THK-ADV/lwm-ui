import {ValidatorFn} from '@angular/forms'
import {Time} from '../../models/time.model'
import type {FormInputBoolean} from './form.input.boolean'
import type {FormInputDate} from './form.input.date'
import type {FormInputNumber} from './form.input.number'
import type {FormInputOption} from './form.input.option'
import type {FormInputSelect} from './form.input.select'
import type {FormInputString, FormInputTextArea} from './form.input.string'
import type {FormInputTime} from './form.input.time'

export type FormDataType = string | number | Date | Time | boolean

export type FormDataStringType = 'text' | 'number' | 'date' | 'time' | 'options' | 'textArea' | 'boolean' | 'select'

// all form input kinds, discriminated by their `type`, so templates can narrow `data` with @switch/@if
export type AnyFormInputData =
    FormInputBoolean |
    FormInputDate |
    FormInputNumber |
    FormInputOption<any> |
    FormInputSelect |
    FormInputString |
    FormInputTextArea |
    FormInputTime

export interface FormInput<Data extends AnyFormInputData = AnyFormInputData> {
    formControlName: string
    displayTitle: string
    isDisabled: boolean
    data: Data
}

export interface FormInputData<T extends FormDataType> {
    type: FormDataStringType
    validator: ValidatorFn | ValidatorFn[]
    value: T
}
