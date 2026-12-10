import {Component, Inject} from '@angular/core'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {Html} from '../../html-builder/html-builder'
import {SafeHtmlPipe} from '../../pipe/safe-html.pipe'
import {MatButton} from '@angular/material/button'

interface Text {
    kind: 'text'
    value: string
}

type ConfirmationBody = Html | Text

interface ConfirmationPayload {
    title: string
    body?: ConfirmationBody
}

export enum ConfirmationResult {
    ok, ko
}

@Component({
    selector: 'lwm-confirm-dialog',
    templateUrl: './confirm-dialog.component.html',
    styleUrls: ['./confirm-dialog.component.scss'],
    standalone: true,
    imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, SafeHtmlPipe]
})
export class ConfirmDialogComponent {

    constructor(
        private dialogRef: MatDialogRef<ConfirmDialogComponent, ConfirmationResult>,
        @Inject(MAT_DIALOG_DATA) readonly payload: ConfirmationPayload
    ) {
    }

    static instance = (
        dialog: MatDialog,
        payload: ConfirmationPayload
    ): MatDialogRef<ConfirmDialogComponent, ConfirmationResult> =>
        dialog.open<ConfirmDialogComponent, ConfirmationPayload, ConfirmationResult>(
            ConfirmDialogComponent, {
                data: payload
            }
        )

    cancel = () =>
        this.dialogRef.close(ConfirmationResult.ko)

    submit = () =>
        this.dialogRef.close(ConfirmationResult.ok)
}
