import {ValidatorFn} from '@angular/forms'

export const invalidChoiceKey = 'invalidObject'

const invalidChoice = {[invalidChoiceKey]: 'Invalide Auswahl'}

// A string is typed text that has not been turned into a choice.
export const mandatoryOption: ValidatorFn = ({value}) =>
    value === null || typeof value === 'string' ? invalidChoice : null

export const optionalOption: ValidatorFn = ({value}) => (value && typeof value === 'string' ? invalidChoice : null)
