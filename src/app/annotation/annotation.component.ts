import {Component, computed, inject, linkedSignal, signal} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {form, FormField, readonly as readOnly, required} from '@angular/forms/signals'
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
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {catchError, EMPTY, finalize, Observable} from 'rxjs'
import {ManagedReportCardEntry} from '../models/report-card-entry.model'
import {DIALOG_WIDTH} from '../shared-dialogs/dialog-constants'
import {AnnotationAtom} from '../models/annotation'
import {fullUserName} from '../utils/component.utils'
import {AnnotationService} from '../services/annotation.service'
import {dateOrderingASC} from '../utils/functions'
import {format} from '../utils/lwmdate-adapter'
import {User} from '../models/user.model'

type AnnotationCountChange = -1 | 0 | 1
type AnnotationData = [ManagedReportCardEntry, User]

@Component({
    selector: 'lwm-annotation',
    templateUrl: './annotation.component.html',
    styleUrls: ['./annotation.component.scss'],
    imports: [
        MatDialogTitle,
        MatDialogContent,
        MatDialogClose,
        FormField,
        MatFormField,
        MatLabel,
        MatInput,
        MatDialogActions,
        MatButton
    ]
})
export class AnnotationComponent {
    private readonly dialogRef = inject<MatDialogRef<AnnotationComponent, AnnotationCountChange>>(MatDialogRef)
    private readonly service = inject(AnnotationService)
    private readonly data = inject<AnnotationData>(MAT_DIALOG_DATA)
    private readonly entry = this.data[0]
    private readonly author = this.data[1].id
    private readonly course = this.entry.labwork.course

    readonly title = `Annotationen für Termin ${this.entry.assignmentIndex + 1} (${this.entry.label}) von ${fullUserName(this.entry.student)}`
    readonly annotations = rxResource({
        stream: () => this.service.fromReportCardEntry(this.course, this.entry.id)
    })
    readonly own = computed(() =>
        this.annotations.hasValue() ? this.annotations.value().find(a => a.author.id === this.author) : undefined
    )
    readonly others = computed(() =>
        this.annotations
            .value()
            ?.filter(a => a.author.id !== this.author)
            .sort((a, b) => dateOrderingASC(a.lastModified, b.lastModified))
    )

    private readonly message = linkedSignal(() => this.own()?.message ?? '')
    readonly saving = signal(false)
    readonly field = form(this.message, path => {
        required(path)
        readOnly(path, () => !this.annotations.hasValue() || this.saving())
    })

    static instance(dialog: MatDialog, entry: ManagedReportCardEntry, user: User) {
        return dialog.open<AnnotationComponent, AnnotationData, AnnotationCountChange>(AnnotationComponent, {
            minWidth: DIALOG_WIDTH,
            data: [entry, user]
        })
    }

    metadata(a: AnnotationAtom) {
        return `${format(a.lastModified, 'dd.MM.yyyy - HH:mm')}: ${fullUserName(a.author)}`
    }

    save() {
        const own = this.own()
        const body = {reportCardEntry: this.entry.id, author: this.author, message: this.message()}
        if (own) {
            this.finish(this.service.update(this.course, body, own.id), 0)
        } else {
            this.finish(this.service.create(this.course, body), 1)
        }
    }

    delete(annotation: AnnotationAtom) {
        this.finish(this.service.delete(this.course, annotation.id), -1)
    }

    private finish(request: Observable<unknown>, change: AnnotationCountChange) {
        this.saving.set(true)
        // Closing would hide the result.
        this.dialogRef.disableClose = true
        request
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.saving.set(false)
                    this.dialogRef.disableClose = false
                })
            )
            .subscribe(() => this.dialogRef.close(change))
    }
}
