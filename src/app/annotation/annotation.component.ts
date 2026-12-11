import {Component, DestroyRef, OnInit, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {ReportCardEntryAtom} from '../models/report-card-entry.model'
import {DIALOG_WIDTH} from '../shared-dialogs/dialog-constants'
import {Annotation, AnnotationAtom} from '../models/annotation'
import {FormControl, FormGroup, Validators, ReactiveFormsModule} from '@angular/forms'
import {Observable} from 'rxjs'
import {fullUserName} from '../utils/component.utils'
import {AnnotationService} from '../services/annotation.service'
import {dateOrderingASC, first, partitionWith, subscribe} from '../utils/functions'
import {format} from '../utils/lwmdate-adapter'
import {User} from '../models/user.model'
import {MatButton} from '@angular/material/button'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel} from '@angular/material/form-field'

export enum AnnotationDialogAction {
    create, update, delete
}

@Component({
    selector: 'lwm-annotation',
    templateUrl: './annotation.component.html',
    styleUrls: ['./annotation.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatDialogTitle, MatDialogContent, ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatDialogActions, MatButton]
})
export class AnnotationComponent implements OnInit {
    private dialogRef = inject<MatDialogRef<AnnotationComponent, [Annotation, AnnotationDialogAction]>>(MatDialogRef)
    private readonly service = inject(AnnotationService)
    private readonly destroyRef = inject(DestroyRef)
    payload = inject<[ReportCardEntryAtom, User]>(MAT_DIALOG_DATA)

    readonly title: string
    readonly formGroup: FormGroup
    readonly messageControl: FormControl

    readonly otherAnnotations = signal<AnnotationAtom[]>([])
    readonly ownAnnotation = signal<AnnotationAtom | undefined>(undefined)

    static instance(
        dialog: MatDialog,
        e: ReportCardEntryAtom,
        user: User
    ): MatDialogRef<AnnotationComponent, [Annotation, AnnotationDialogAction]> {
        return dialog.open<AnnotationComponent>(AnnotationComponent, {
            minWidth: DIALOG_WIDTH,
            data: [e, user]
        })
    }

    constructor() {
        this.title = `Annotationen für Termin ${this.reportCardEntry().assignmentIndex + 1} (${this.reportCardEntry().label}) von ${fullUserName(this.reportCardEntry().student)}`
        this.messageControl = new FormControl(undefined, Validators.required)
        this.formGroup = new FormGroup({
            'message': this.messageControl,
        })
    }

    ngOnInit() {
        subscribe(
            this.service.fromReportCardEntry(this.courseId(), this.reportCardEntry().id).pipe(takeUntilDestroyed(this.destroyRef)),
            annotations => {
                const [own, others] = partitionWith(annotations, a => a.author.id === this.user().id ? a : undefined)
                const ownAnnotation = first(own)
                this.ownAnnotation.set(ownAnnotation)

                if (ownAnnotation) {
                    this.messageControl.setValue(ownAnnotation.message)
                }

                this.otherAnnotations.set(others.sort((lhs, rhs) => dateOrderingASC(lhs.lastModified, rhs.lastModified)))
            }
        )
    }

    private user = () =>
        this.payload[1]

    private reportCardEntry = () =>
        this.payload[0]

    private courseId = () =>
        this.reportCardEntry().labwork.course

    private makeProtocol = () => ({
        reportCardEntry: this.reportCardEntry().id,
        author: this.user().id,
        message: this.messageControl.value as string
    })

    private finishDialog = (annotation$: Observable<Annotation>, action: AnnotationDialogAction) =>
        subscribe(annotation$.pipe(takeUntilDestroyed(this.destroyRef)), a => this.dialogRef.close([a, action]))

    showAnnotationData = (a: AnnotationAtom) =>
        a.message

    showAnnotationMetadata = (a: AnnotationAtom) =>
        `${format(a.lastModified, 'dd.MM.yyyy - HH:mm')}: ${fullUserName(a.author)}`

    onCancel = () =>
        this.dialogRef.close(undefined)

    onUpdate = () => {
        const ownAnnotation = this.ownAnnotation()
        return this.formGroup.valid &&
            ownAnnotation &&
            this.finishDialog(
                this.service.update(
                    this.courseId(),
                    this.makeProtocol(),
                    ownAnnotation.id
                ),
                AnnotationDialogAction.update
            )
    }

    onCreate = () =>
        this.formGroup.valid &&
        this.finishDialog(
            this.service.create(
                this.courseId(),
                this.makeProtocol()
            ),
            AnnotationDialogAction.create
        )

    onDelete = () => {
        const ownAnnotation = this.ownAnnotation()
        return ownAnnotation &&
            this.finishDialog(
                this.service.delete(
                    this.courseId(),
                    ownAnnotation.id
                ),
                AnnotationDialogAction.delete
            )
    }

    hasOwnAnnotation = () =>
        this.ownAnnotation() !== undefined
}
