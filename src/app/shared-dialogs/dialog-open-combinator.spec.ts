import {ApplicationRef} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {ConfirmDialogComponent} from './confirm-dialog/confirm-dialog.component'
import {DeleteDialogComponent} from './delete/delete-dialog.component'
import {openDialog} from './dialog-open-combinator'

const dialogs = {
    confirm: (dialog: MatDialog) => ConfirmDialogComponent.instance(dialog, {title: 'Notenhefte erstellen?'}),
    delete: (dialog: MatDialog) => DeleteDialogComponent.instance(dialog, {id: 'r', label: 'Raum'})
}

describe.each(['confirm', 'delete'] as const)('The %s dialog', kind => {
    async function answer(respond: (buttons: HTMLElement[]) => void) {
        const request = vi.fn(() => of({}))
        const done = new Promise<void>(complete =>
            openDialog<unknown, unknown, object>(dialogs[kind](TestBed.inject(MatDialog)), request).subscribe({
                complete
            })
        )
        await TestBed.inject(ApplicationRef).whenStable()
        respond([...document.querySelectorAll<HTMLElement>('mat-dialog-actions button')])
        await done
        return request
    }

    it('sends no request when cancelled or dismissed', async () => {
        expect(await answer(([cancel]) => cancel.click())).not.toHaveBeenCalled()
        const escape = new KeyboardEvent('keydown', {key: 'Escape', keyCode: 27, bubbles: true})
        const dismissed = await answer(() => document.querySelector('mat-dialog-container')!.dispatchEvent(escape))
        expect(dismissed).not.toHaveBeenCalled()
    })

    it('sends one request when confirmed', async () => {
        expect(await answer(buttons => buttons.at(-1)!.click())).toHaveBeenCalledOnce()
    })
})
