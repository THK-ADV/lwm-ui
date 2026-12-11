import {Component, inject, ChangeDetectionStrategy} from '@angular/core'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogActions} from '@angular/material/dialog'
import {MatButton} from '@angular/material/button'

export interface First {
    kind: 'first'
    text: string
}

export interface Second {
    kind: 'second'
    text: string
}

export type Decision = First | Second

interface DecisionPayload {
    first: string,
    second: string
}

@Component({
    selector: 'lwm-decision-dialog',
    templateUrl: './decision-dialog.component.html',
    styleUrls: ['./decision-dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatDialogTitle, MatDialogActions, MatButton]
})
export class DecisionDialogComponent {
    private dialogRef = inject<MatDialogRef<DecisionDialogComponent, Decision>>(MatDialogRef)
    readonly payload = inject<DecisionPayload>(MAT_DIALOG_DATA)

    static instance(
        dialog: MatDialog,
        first: string,
        second: string
    ): MatDialogRef<DecisionDialogComponent, Decision> {
        return dialog.open<DecisionDialogComponent, DecisionPayload, Decision>(DecisionDialogComponent, {
            data: {first: first, second: second}
        })
    }

    cancel = () => this.dialogRef.close(undefined)

    first = () => this.dialogRef.close({kind: 'first', text: this.payload.first})

    second = () => this.dialogRef.close({kind: 'second', text: this.payload.second})
}
