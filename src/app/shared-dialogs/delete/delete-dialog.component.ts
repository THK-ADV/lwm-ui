import {Component, Inject, OnInit} from '@angular/core'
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
    standalone: true,
    imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatDialogClose]
})
export class DeleteDialogComponent {
    constructor(public dialogRef: MatDialogRef<DeleteDialogComponent, string>, @Inject(MAT_DIALOG_DATA) public data: DialogData) {
    }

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
