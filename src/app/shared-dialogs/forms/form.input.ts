import {FormControl, FormGroup, ValidatorFn, Validators} from '@angular/forms'
import {defer, Observable, of} from 'rxjs'
import {invalidChoiceKey} from '../../utils/form.validator'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../dialog.mode'
import {FormInputOption} from './form.input.option'

function required<T>(value: T, disabled = false) {
    return new FormControl({value, disabled}, {nonNullable: true, validators: Validators.required})
}

export const textField = (title: string, value = '', disabled = false) =>
    ({title, type: 'text', control: required(value, disabled)}) as const

export const textArea = (title: string, value = '') => ({title, type: 'textArea', control: required(value)}) as const

export const dateField = (title: string, value?: Date, disabled = false) =>
    ({title, type: 'date', control: required(value ?? null, disabled)}) as const

export const toggle = (title: string, value = false) => ({title, type: 'boolean', control: required(value)}) as const

export const numberField = (title: string, value = 0) => ({
    title,
    type: 'number' as const,
    control: new FormControl(value, {nonNullable: true, validators: [Validators.required, Validators.min(0)]})
})

export const selectField = <T extends string>(title: string, value: T, choices: readonly T[], disabled = false) =>
    ({title, type: 'select', choices, control: required(value, disabled)}) as const

// An existing value is fixed unless the field stays editable.
export function autocomplete<T>(
    title: string,
    display: (value: T) => string,
    load: () => Observable<T[]>,
    existing?: T,
    editable = false
) {
    const fixed = !!existing && !editable
    const options = fixed ? of<T[]>([]) : defer(load)
    return {
        title,
        type: 'options' as const,
        control: required(existing ?? null, fixed),
        option: (name: string) => new FormInputOption(name, invalidChoiceKey, true, display, options)
    }
}

type Field = ReturnType<
    | typeof textField
    | typeof textArea
    | typeof dateField
    | typeof toggle
    | typeof numberField
    | typeof selectField
    | typeof autocomplete<any>
>
// The dialog only submits valid, required controls. Fixed fields keep their raw model values.
type Values<F extends Record<string, Field>> = {[K in keyof F]: NonNullable<NonNullable<F[K]>['control']['value']>}

export interface FormPayload<P> {
    headerTitle: string
    submitTitle: string
    fields: (Field & {attr: string})[]
    formGroup: FormGroup
    makeProtocol: () => P
}

export function dialogForm<F extends Record<string, Field>, P>(
    mode: DialogMode,
    title: string,
    inputs: F,
    submit: (values: Values<F>) => P,
    validator?: ValidatorFn
): FormPayload<P> {
    const fields = Object.entries(inputs).map(([attr, field]) => ({attr, ...field}))
    const formGroup = new FormGroup(Object.fromEntries(fields.map(f => [f.attr, f.control])), validator)
    return {
        headerTitle: dialogTitle(mode, title),
        submitTitle: dialogSubmitTitle(mode),
        fields,
        formGroup,
        // Object.entries loses the control names. getRawValue includes the fixed fields on edit.
        makeProtocol: () => submit(formGroup.getRawValue() as Values<F>)
    }
}
