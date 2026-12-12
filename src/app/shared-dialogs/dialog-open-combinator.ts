import {FormPayload} from './forms/form.input'
import {DestroyRef} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MatDialog, MatDialogRef} from '@angular/material/dialog'
import {EMPTY, identity, MonoTypeOperatorFunction, Observable, Subscription} from 'rxjs'
import {switchMap} from 'rxjs/operators'
import {CreateUpdateDialogComponent} from './create-update/create-update-dialog.component'
import {ConfirmationResult, ConfirmDialogComponent} from './confirm-dialog/confirm-dialog.component'
import {foldUndefined} from '../utils/functions'
import {DeleteDialogComponent} from './delete/delete-dialog.component'

// TODO use this abstraction everywhere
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
): Observable<A> => dialog
    .afterClosed()
    .pipe(switchMap(x => {
        if (x !== undefined && x === ConfirmationResult.ok) {
            return andThen()
        } else {
            return EMPTY
        }
    }))

// without a DestroyRef, the request triggered by the dialog completes even if the calling view is destroyed meanwhile
const untilDestroyed = <A>(destroyRef?: DestroyRef): MonoTypeOperatorFunction<A> =>
    destroyRef ? takeUntilDestroyed<A>(destroyRef) : identity

const emptyResultError = () => new Error('Die Anfrage lieferte kein Ergebnis')

export const subscribeConfirmationDialog = <A>(
    dialog: MatDialogRef<ConfirmDialogComponent, ConfirmationResult>,
    andThen: () => Observable<A>,
    success: (a: A) => void,
    failure: (e: Error) => void,
    destroyRef?: DestroyRef
): Subscription => openConfirmationDialog(dialog, andThen)
    .pipe(untilDestroyed(destroyRef))
    .subscribe(a => foldUndefined(a, success, () => failure(emptyResultError())), failure)

export const subscribeDeleteDialog = <A>(
    dialog: MatDialogRef<DeleteDialogComponent, string>,
    andThen: (id: string) => Observable<A>,
    success: (a: A) => void,
    failure: (e: Error) => void,
    destroyRef?: DestroyRef
): Subscription => openDialog(dialog, andThen)
    .pipe(untilDestroyed(destroyRef))
    .subscribe(a => foldUndefined(a, success, () => failure(emptyResultError())), failure)
