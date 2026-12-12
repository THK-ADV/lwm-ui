import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {vi} from 'vitest'
import {FormInputString} from '../forms/form.input.string'
import {FormInputNumber} from '../forms/form.input.number'
import {CreateUpdateDialogComponent, FormPayload, FormOutputData} from './create-update-dialog.component'

it('prevents native form navigation and submits only valid editable values', async () => {
    const close = vi.fn()
    const payload: FormPayload<FormOutputData[]> = {
        headerTitle: 'Raum bearbeiten',
        submitTitle: 'Aktualisieren',
        data: [
            {formControlName: 'label', displayTitle: 'Raum', isDisabled: true, data: new FormInputString('Halle')},
            {formControlName: 'capacity', displayTitle: 'Kapazität', isDisabled: false, data: new FormInputNumber(-1)}
        ],
        makeProtocol: output => output
    }
    TestBed.configureTestingModule({providers: [
        {provide: MAT_DIALOG_DATA, useValue: payload},
        {provide: MatDialogRef, useValue: {close}}
    ]})
    const fixture = TestBed.createComponent(CreateUpdateDialogComponent)
    await fixture.whenStable()
    const form = fixture.nativeElement.querySelector('form')
    const submit = () => form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}))
    expect(submit()).toBe(false)
    expect(close).not.toHaveBeenCalled()
    fixture.componentInstance.formGroup.controls.capacity.setValue('0')
    expect(submit()).toBe(false)
    expect(close).toHaveBeenCalledExactlyOnceWith([{attr: 'capacity', value: 0}])
})
