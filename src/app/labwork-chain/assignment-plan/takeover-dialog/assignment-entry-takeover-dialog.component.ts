import {Component, DestroyRef, OnInit, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {AssignmentEntry} from '../../../models/assignment-plan.model'
import {AssignmentEntriesService} from '../../../services/assignment-entries.service'
import {LabworkService} from '../../../services/labwork.service'
import {LabworkAtom} from '../../../models/labwork.model'
import {map} from 'rxjs/operators'
import {Observable, Subscription} from 'rxjs'
import {subscribe} from '../../../utils/functions'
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
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatDialogTitle, MatDialogContent, MatCard, MatCardContent, MatFormField, MatLabel, MatSelect, MatOption, MatDialogActions, MatButton, AsyncPipe]
})
export class AssignmentEntryTakeoverDialogComponent implements OnInit {
    private dialogRef = inject<MatDialogRef<AssignmentEntryTakeoverDialogComponent, Readonly<string>>>(MatDialogRef)
    private current = inject<LabworkAtom>(MAT_DIALOG_DATA)
    private readonly assignmentEntryService = inject(AssignmentEntriesService)
    private readonly labworkService = inject(LabworkService)
    private readonly destroyRef = inject(DestroyRef)

    labworks$!: Observable<LabworkAtom[]>
    readonly entries = signal<AssignmentEntry[]>([])
    readonly selected = signal<LabworkAtom | undefined>(undefined)
    private entriesSub?: Subscription

    select = (labwork: LabworkAtom) => {
        this.selected.set(labwork)
        this.entries.set([])

        const entries$ = this.assignmentEntryService
            .getAllWithFilter(labwork.course.id, {attribute: 'labwork', value: labwork.id})
            .pipe(
                map(xs => xs.sort((lhs, rhs) => lhs.index - rhs.index)),
                takeUntilDestroyed(this.destroyRef)
            )

        // only the entries of the latest selection are of interest
        this.entriesSub?.unsubscribe()
        this.entriesSub = subscribe(entries$, xs => this.entries.set(xs))
    }

    static instance(
        dialog: MatDialog,
        labwork: Readonly<LabworkAtom>
    ): MatDialogRef<AssignmentEntryTakeoverDialogComponent, Readonly<string>> {
        return dialog.open<AssignmentEntryTakeoverDialogComponent, LabworkAtom, Readonly<string>>(
            AssignmentEntryTakeoverDialogComponent,
            {
                data: labwork
            })
    }

    ngOnInit(): void {
        this.labworks$ = this.labworkService.getAll(this.current.course.id, this.current.semester.id).pipe(
            map(xs => xs
                .filter(x => x.id !== this.current.id)
                .sort((lhs, rhs) => lhs.label.localeCompare(rhs.label))
            )
        )
    }

    cancel = () => this.dialogRef.close(undefined)

    display = (e: AssignmentEntry): string => e.label

    takeOver = () => this.dialogRef.close(this.selected()?.id)
}
