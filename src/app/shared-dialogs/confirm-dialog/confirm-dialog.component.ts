import {Component, inject} from '@angular/core'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose
} from '@angular/material/dialog'
import {MatButton} from '@angular/material/button'

interface ConfirmationPayload {
    title: string
    body?: string[]
}

@Component({
    selector: 'lwm-confirm-dialog',
    templateUrl: './confirm-dialog.component.html',
    imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose, MatButton]
})
export class ConfirmDialogComponent {
    readonly payload = inject<ConfirmationPayload>(MAT_DIALOG_DATA)

    static instance = (dialog: MatDialog, payload: ConfirmationPayload): MatDialogRef<ConfirmDialogComponent, true> =>
        dialog.open(ConfirmDialogComponent, {data: payload})
}
