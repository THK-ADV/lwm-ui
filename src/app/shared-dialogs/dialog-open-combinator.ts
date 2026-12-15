import {FormPayload} from './forms/form.input'
import {DestroyRef} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MatDialog, MatDialogRef} from '@angular/material/dialog'
import {EMPTY, Observable} from 'rxjs'
import {switchMap} from 'rxjs/operators'
import {CreateUpdateDialogComponent} from './create-update/create-update-dialog.component'
import {ConfirmationResult, ConfirmDialogComponent} from './confirm-dialog/confirm-dialog.component'
import {DeleteDialogComponent} from './delete/delete-dialog.component'

export const openDialog = <T, R, U>(dialogRef: MatDialogRef<T, R>, andThen: (e: R) => Observable<U>) => {
    return dialogRef.afterClosed().pipe(switchMap(x => x !== undefined ? andThen(x) : EMPTY))
}

export const openDialogFromPayload = <T, U>(
    dialog: MatDialog,
    payload: FormPayload<T>,
    andThen: (e: T) => Observable<U>
): Observable<U> => {
    const dialogRef = CreateUpdateDialogComponent.instance(dialog, payload)
    return openDialog(dialogRef, andThen)
}

export const openConfirmationDialog = <A>(
    dialog: MatDialogRef<ConfirmDialogComponent, ConfirmationResult>,
    andThen: () => Observable<A>
): Observable<A> => openDialog(dialog, result => result === ConfirmationResult.ok ? andThen() : EMPTY)

export function subscribeDeleteDialog<A>(
    dialog: MatDialogRef<DeleteDialogComponent, string>,
    andThen: (id: string) => Observable<A>,
    success: (a: A) => void,
    failure: (e: Error) => void,
    destroyRef?: DestroyRef
) {
    const deletion = openDialog(dialog, andThen)
    // Some multi-step writes must finish even after the caller has left the page.
    const result = destroyRef ? deletion.pipe(takeUntilDestroyed(destroyRef)) : deletion
    return result.subscribe({
        next: value => value === undefined ? failure(new Error('Die Anfrage lieferte kein Ergebnis')) : success(value),
        error: failure
    })
}
