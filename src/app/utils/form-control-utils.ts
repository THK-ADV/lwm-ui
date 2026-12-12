import {AbstractControl} from '@angular/forms'

export const resetControl = (control: Readonly<AbstractControl>) => {
    control.setValue('', {emitEvent: true})
    control.markAsUntouched()
}
