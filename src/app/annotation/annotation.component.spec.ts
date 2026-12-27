import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {of, Subject, throwError} from 'rxjs'
import {vi} from 'vitest'
import {AnnotationService} from '../services/annotation.service'
import {AnnotationComponent} from './annotation.component'

function setup() {
    const close = vi.fn()
    const dialogRef = {close, disableClose: false}
    const service = {
        fromReportCardEntry: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn()
    }
    const entry = {id: 'entry', student: {}, labwork: {course: 'course'}}
    TestBed.configureTestingModule({
        providers: [
            {provide: MAT_DIALOG_DATA, useValue: [entry, {id: 'me'}]},
            {provide: MatDialogRef, useValue: dialogRef},
            {provide: AnnotationService, useValue: service}
        ]
    })
    const fixture = TestBed.createComponent(AnnotationComponent)
    const textarea = () => fixture.nativeElement.querySelector('textarea')
    const save = () => fixture.nativeElement.querySelector('button:last-child')
    return {fixture, service, dialogRef, close, textarea, save}
}

it('waits for the initial load and prevents empty or duplicate submissions', async () => {
    const {fixture, service, dialogRef, close, textarea, save} = setup()
    const loading = new Subject()
    const saving = new Subject()
    service.fromReportCardEntry.mockReturnValue(loading)
    service.create.mockReturnValue(saving)
    fixture.detectChanges()
    const field = textarea()
    expect(fixture.nativeElement.querySelector('[cdkFocusInitial]')).toBe(field)
    expect(field.readOnly).toBe(true)
    field.focus()
    await vi.waitFor(() => expect(loading.observed).toBe(true))
    loading.next([])
    loading.complete()
    await fixture.whenStable()
    expect(document.activeElement).toBe(field)
    expect(field.readOnly).toBe(false)
    expect(save().disabled).toBe(true)
    field.value = 'Test'
    field.dispatchEvent(new Event('input'))
    await fixture.whenStable()
    save().click()
    await fixture.whenStable()
    expect(save().disabled).toBe(true)
    expect(service.create).toHaveBeenCalledWith('course', {reportCardEntry: 'entry', author: 'me', message: 'Test'})
    // Neither closing nor leaving may hide or cancel a running request.
    expect(dialogRef.disableClose).toBe(true)
    fixture.destroy()
    expect(saving.observed).toBe(true)
    saving.next({})
    saving.complete()
    expect(close).toHaveBeenCalledWith(1)
})

it('keeps the edited annotation on error and allows retrying', async () => {
    const {fixture, service, close, textarea, save} = setup()
    service.fromReportCardEntry.mockReturnValue(of([{id: 'own', author: {id: 'me'}, message: 'Alt'}]))
    service.update.mockReturnValueOnce(throwError(() => new Error())).mockReturnValue(of({}))
    await fixture.whenStable()
    expect(textarea().value).toBe('Alt')
    textarea().value = 'Neu'
    textarea().dispatchEvent(new Event('input'))
    await fixture.whenStable()
    save().click()
    await fixture.whenStable()
    expect(close).not.toHaveBeenCalled()
    expect(textarea().value).toBe('Neu')
    save().click()
    expect(service.update).toHaveBeenCalledWith('course', expect.objectContaining({message: 'Neu'}), 'own')
    expect(close).toHaveBeenCalledWith(0)
})

it('deletes only the current author’s annotation', async () => {
    const {fixture, service, close} = setup()
    service.fromReportCardEntry.mockReturnValue(
        of([
            {id: 'other', author: {id: 'other'}, message: 'Andere', lastModified: new Date()},
            {id: 'mine', author: {id: 'me'}, message: 'Meine'}
        ])
    )
    service.delete.mockReturnValue(of({}))
    await fixture.whenStable()
    expect(fixture.nativeElement.querySelector('.annotationData').textContent).toBe('Andere')
    fixture.nativeElement.querySelector('mat-dialog-actions button:nth-child(2)').click()
    expect(service.delete).toHaveBeenCalledWith('course', 'mine')
    expect(close).toHaveBeenCalledWith(-1)
})
