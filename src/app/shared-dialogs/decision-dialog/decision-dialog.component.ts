import {Component, inject} from '@angular/core'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogActions,
    MatDialogClose
} from '@angular/material/dialog'
import {MatButton} from '@angular/material/button'

export type Decision = 'first' | 'second'

interface DecisionPayload {
    first: string
    second: string
}

@Component({
    selector: 'lwm-decision-dialog',
    templateUrl: './decision-dialog.component.html',
    imports: [MatDialogTitle, MatDialogActions, MatDialogClose, MatButton]
})
export class DecisionDialogComponent {
    readonly payload = inject<DecisionPayload>(MAT_DIALOG_DATA)

    static instance(dialog: MatDialog, first: string, second: string): MatDialogRef<DecisionDialogComponent, Decision> {
        return dialog.open<DecisionDialogComponent, DecisionPayload, Decision>(DecisionDialogComponent, {
            data: {first: first, second: second}
        })
    }
}
