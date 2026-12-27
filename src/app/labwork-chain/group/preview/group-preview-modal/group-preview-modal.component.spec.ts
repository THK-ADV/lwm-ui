import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {vi} from 'vitest'
import {GroupPreviewModalComponent} from './group-preview-modal.component'

it('validates only the selected strategy and preserves a disabled semester preference', () => {
    const close = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: MAT_DIALOG_DATA, useValue: 5},
            {provide: MatDialogRef, useValue: {close}}
        ]
    })
    const dialog = TestBed.createComponent(GroupPreviewModalComponent).componentInstance
    const form = dialog.formGroup
    dialog.submit()
    form.patchValue({strategy: 'count', count: 0})
    dialog.submit()
    expect(close).not.toHaveBeenCalled()
    form.patchValue({count: 2})
    expect(form.valid).toBe(true)
    form.patchValue({strategy: 'min-max', min: 2, max: 2})
    expect(form.invalid).toBe(true)
    form.patchValue({count: null, max: 3, considerSemesterIndex: false})
    dialog.submit()
    expect(close).toHaveBeenCalledWith({strategy: {min: 2, max: 3}, considerSemesterIndex: false})
})
