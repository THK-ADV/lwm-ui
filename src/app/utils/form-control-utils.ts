import {AbstractControl} from '@angular/forms'

export const resetControls = (controls: Readonly<AbstractControl>[]) => {
    controls.forEach(resetControl)
}

export const resetControl = (control: Readonly<AbstractControl>) => {
    control.setValue('', {emitEvent: true})
    control.markAsUntouched()
}
