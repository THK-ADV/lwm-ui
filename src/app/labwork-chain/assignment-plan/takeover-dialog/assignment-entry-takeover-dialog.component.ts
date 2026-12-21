import {Component, inject, signal} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions
} from '@angular/material/dialog'
import {AssignmentEntriesService} from '../../../services/assignment-entries.service'
import {LabworkService} from '../../../services/labwork.service'
import {LabworkAtom} from '../../../models/labwork.model'
import {catchError, map, of} from 'rxjs'
import {AsyncPipe} from '@angular/common'
import {MatButton} from '@angular/material/button'
import {MatOption} from '@angular/material/core'
import {MatSelect} from '@angular/material/select'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatCard, MatCardContent} from '@angular/material/card'

@Component({
    selector: 'lwm-assignment-entry-takeover-dialog',
    templateUrl: './assignment-entry-takeover-dialog.component.html',
    styleUrls: ['./assignment-entry-takeover-dialog.component.scss'],
    imports: [
        MatDialogTitle,
        MatDialogContent,
        MatCard,
        MatCardContent,
        MatFormField,
        MatLabel,
        MatSelect,
        MatOption,
        MatDialogActions,
        MatButton,
        AsyncPipe
    ]
})
export class AssignmentEntryTakeoverDialogComponent {
    private dialogRef = inject<MatDialogRef<AssignmentEntryTakeoverDialogComponent, string>>(MatDialogRef)
    private readonly current = inject<LabworkAtom>(MAT_DIALOG_DATA)
    private readonly assignmentEntryService = inject(AssignmentEntriesService)
    private readonly labworkService = inject(LabworkService)

    readonly labworks$ = this.labworkService
        .getAll(this.current.course.id, this.current.semester.id)
        .pipe(map(xs => xs.filter(x => x.id !== this.current.id).sort((a, b) => a.label.localeCompare(b.label))))
    readonly selected = signal<LabworkAtom | undefined>(undefined)
    readonly entries = rxResource({
        params: this.selected,
        defaultValue: [],
        stream: ({params}) =>
            this.assignmentEntryService.getAll(params.course.id, params.id).pipe(
                map(entries => entries.sort((a, b) => a.index - b.index)),
                catchError(() => of([]))
            )
    })

    static instance(
        dialog: MatDialog,
        labwork: Readonly<LabworkAtom>
    ): MatDialogRef<AssignmentEntryTakeoverDialogComponent, string> {
        return dialog.open<AssignmentEntryTakeoverDialogComponent, LabworkAtom, string>(
            AssignmentEntryTakeoverDialogComponent,
            {
                data: labwork
            }
        )
    }

    cancel = () => this.dialogRef.close()

    takeOver = () => this.dialogRef.close(this.selected()?.id)
}
