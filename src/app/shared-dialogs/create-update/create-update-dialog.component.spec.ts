import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {vi} from 'vitest'
import {dialogForm, numberField, textField} from '../forms/form.input'
import {DialogMode} from '../dialog.mode'
import {CreateUpdateDialogComponent} from './create-update-dialog.component'

it('prevents native navigation and submits only valid editable values', async () => {
    const close = vi.fn()
    const payload = dialogForm(DialogMode.edit, 'Raum', {
        label: textField('Raum', 'Halle', true),
        capacity: numberField('Kapazität', -1)
    }, ({capacity}) => ({capacity}))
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
    const input = form.querySelector('input[type=number]')
    input.value = '0'
    input.dispatchEvent(new Event('input'))
    expect(submit()).toBe(false)
    expect(close).toHaveBeenCalledExactlyOnceWith({capacity: 0})
})
