import {Component, inject} from '@angular/core'
import {FormControl, FormGroup, Validators, ReactiveFormsModule} from '@angular/forms'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions
} from '@angular/material/dialog'
import {SchedulePreviewConfig} from '../../../../models/group-strategy.model'
import {MatButton} from '@angular/material/button'
import {MatSlideToggle} from '@angular/material/slide-toggle'
import {MatInput} from '@angular/material/input'
import {MatOption} from '@angular/material/core'
import {MatSelect} from '@angular/material/select'
import {MatFormField, MatLabel, MatError} from '@angular/material/form-field'

@Component({
    selector: 'lwm-group-preview-modal',
    templateUrl: './group-preview-modal.component.html',
    imports: [
        MatDialogTitle,
        MatDialogContent,
        ReactiveFormsModule,
        MatFormField,
        MatLabel,
        MatSelect,
        MatOption,
        MatInput,
        MatError,
        MatSlideToggle,
        MatDialogActions,
        MatButton
    ]
})
export class GroupPreviewModalComponent {
    private readonly dialogRef = inject<MatDialogRef<GroupPreviewModalComponent, SchedulePreviewConfig>>(MatDialogRef)
    readonly applications = inject<number>(MAT_DIALOG_DATA)

    readonly formGroup = new FormGroup(
        {
            strategy: new FormControl<'min-max' | 'count' | null>(null, Validators.required),
            count: new FormControl<number | null>(null),
            min: new FormControl<number | null>(null),
            max: new FormControl<number | null>(null),
            considerSemesterIndex: new FormControl(true, {nonNullable: true})
        },
        group => {
            const {strategy, count, min, max} = group.value
            if (strategy === 'count' && !(count > 0)) return {count: true}
            if (strategy === 'min-max' && !(min > 0 && min < max)) return {range: true}
            return null
        }
    )

    static instance(
        dialog: MatDialog,
        applications: number
    ): MatDialogRef<GroupPreviewModalComponent, SchedulePreviewConfig> {
        return dialog.open<GroupPreviewModalComponent, number, SchedulePreviewConfig>(GroupPreviewModalComponent, {
            data: applications
        })
    }

    cancel() {
        this.dialogRef.close()
    }

    submit() {
        if (this.formGroup.invalid) {
            this.formGroup.markAllAsTouched()
            return
        }

        const {strategy, count, min, max, considerSemesterIndex} = this.formGroup.getRawValue()
        this.dialogRef.close({
            strategy: strategy === 'count' ? {count: count!} : {min: min!, max: max!},
            considerSemesterIndex
        })
    }
}
