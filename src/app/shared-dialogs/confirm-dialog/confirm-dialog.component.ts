import {Component, inject} from '@angular/core'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions
} from '@angular/material/dialog'
import {MatButton} from '@angular/material/button'

interface ConfirmationPayload {
    title: string
    /** One paragraph per line */
    body?: string[]
    /** Names the action on the button */
    confirm?: string
    danger?: boolean
}

export enum ConfirmationResult {
    ok,
    ko
}

@Component({
    selector: 'lwm-confirm-dialog',
    templateUrl: './confirm-dialog.component.html',
    styleUrls: ['./confirm-dialog.component.scss'],
    imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton]
})
export class ConfirmDialogComponent {
    private dialogRef = inject<MatDialogRef<ConfirmDialogComponent, ConfirmationResult>>(MatDialogRef)
    readonly payload = inject<ConfirmationPayload>(MAT_DIALOG_DATA)

    static instance = (
        dialog: MatDialog,
        payload: ConfirmationPayload
    ): MatDialogRef<ConfirmDialogComponent, ConfirmationResult> =>
        dialog.open<ConfirmDialogComponent, ConfirmationPayload, ConfirmationResult>(ConfirmDialogComponent, {
            data: payload
        })

    cancel = () => this.dialogRef.close(ConfirmationResult.ko)

    submit = () => this.dialogRef.close(ConfirmationResult.ok)
}
