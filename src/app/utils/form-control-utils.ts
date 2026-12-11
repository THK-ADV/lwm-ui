import {AnyFormInputData, FormInput} from '../shared-dialogs/forms/form.input'
import {FormInputOption} from '../shared-dialogs/forms/form.input.option'
import {AbstractControl} from '@angular/forms'

export const isOption = (d: AnyFormInputData): d is FormInputOption<any> =>
    d.type === 'options'

export const foreachOption = (inputs: FormInput[], f: (o: FormInputOption<any>) => void) => {
    inputs.forEach(d => {
        if (isOption(d.data)) {
            f(d.data)
        }
    })
}

export const hasOptionError = (formInputData: AnyFormInputData): boolean => {
    return isOption(formInputData) ? formInputData.hasError() : false
}

export const getOptionErrorMessage = (formInputData: AnyFormInputData): string => {
    return isOption(formInputData) ? formInputData.getErrorMessage() : ''
}

export const resetControls = (controls: Readonly<AbstractControl>[]) => {
    controls.forEach(resetControl)
}

export const resetControl = (control: Readonly<AbstractControl>) => {
    control.setValue('', {emitEvent: true})
    control.markAsUntouched()
}
