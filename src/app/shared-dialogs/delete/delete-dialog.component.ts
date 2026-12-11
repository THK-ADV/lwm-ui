import {Component, OnInit, inject, ChangeDetectionStrategy} from '@angular/core'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose} from '@angular/material/dialog'
import {DIALOG_WIDTH} from '../dialog-constants'
import {UniqueEntity} from '../../models/unique.entity.model'
import {MatButton} from '@angular/material/button'

interface DialogData extends UniqueEntity {
    label: string
}

@Component({
    selector: 'app-delete-dialog',
    templateUrl: './delete-dialog.component.html',
    styleUrls: ['./delete-dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatDialogClose]
})
export class DeleteDialogComponent {
    dialogRef = inject<MatDialogRef<DeleteDialogComponent, string>>(MatDialogRef)
    data = inject<DialogData>(MAT_DIALOG_DATA)

    static instance(dialog: MatDialog, data: DialogData): MatDialogRef<DeleteDialogComponent, string> {
        return dialog.open(DeleteDialogComponent, {
            width: DIALOG_WIDTH,
            data: data
        })
    }

    onNoClick(): void {
        this.dialogRef.close()
    }
}
