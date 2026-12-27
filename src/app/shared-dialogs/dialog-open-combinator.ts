import {DIALOG_WIDTH} from './dialog-constants'
import {FormPayload} from './forms/form.input'
import {MatDialog, MatDialogRef} from '@angular/material/dialog'
import {EMPTY, Observable} from 'rxjs'
import {switchMap} from 'rxjs/operators'
import {CreateUpdateDialogComponent} from './create-update/create-update-dialog.component'

export const openDialog = <T, R, U>(dialogRef: MatDialogRef<T, R>, andThen: (e: R) => Observable<U>) => {
    return dialogRef.afterClosed().pipe(switchMap(x => (x !== undefined ? andThen(x) : EMPTY)))
}

export const openDialogFromPayload = <T, U>(
    dialog: MatDialog,
    payload: FormPayload<T>,
    andThen: (e: T) => Observable<U>
): Observable<U> => {
    const dialogRef = dialog.open<CreateUpdateDialogComponent<T>, FormPayload<T>, T>(CreateUpdateDialogComponent, {
        width: DIALOG_WIDTH,
        data: payload
    })
    return openDialog(dialogRef, andThen)
}
