import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {AlertService} from '../services/alert.service'
import {DialogMode} from '../shared-dialogs/dialog.mode'
import {dialogForm, textField} from '../shared-dialogs/forms/form.input'
import {AbstractCrudComponent} from './abstract-crud.component'

it('finishes and reports a confirmed write after the page was left', async () => {
    const report = vi.spyOn(TestBed.inject(AlertService), 'reportSuccess')
    const created = new Subject<{id: string; label: string}>()
    const create = vi.fn(() => created)
    const fixture = TestBed.createComponent(AbstractCrudComponent)
    fixture.componentRef.setInput('headerTitle', 'Räume')
    fixture.componentRef.setInput('data$', of([]))
    fixture.componentRef.setInput('sort', {active: 'label', direction: 'asc'})
    fixture.componentRef.setInput('form', {
        dialog: (mode: DialogMode) => dialogForm(mode, 'Raum', {label: textField('Raum', 'Halle')}, values => values),
        create,
        update: vi.fn()
    })
    await fixture.whenStable()
    fixture.componentInstance.openForm()
    await fixture.whenStable()
    document.querySelector<HTMLElement>('mat-dialog-actions button[color=primary]')!.click()
    await vi.waitFor(() => expect(create).toHaveBeenCalledOnce())

    fixture.destroy()
    expect(created.observed).toBe(true)
    created.next({id: 'r', label: 'Halle'})
    expect(report).toHaveBeenCalledExactlyOnceWith('„Halle“ hinzugefügt.')
})
