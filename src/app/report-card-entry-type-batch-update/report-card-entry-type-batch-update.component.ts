import {UserContext} from '../security/user-context'
import {Component, DestroyRef, inject} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {ReportCardEntryTypeService} from '../services/report-card-entry-type.service'
import {ActivatedRoute} from '@angular/router'
import {params} from '../resolver/course-labwork-param-resolver'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {Observable} from 'rxjs'
import {AssignmentEntry, AssignmentEntryType} from '../models/assignment-plan.model'
import {FormControl, FormGroup, Validators, ReactiveFormsModule, FormsModule} from '@angular/forms'
import {partitionWith} from '../utils/functions'
import {User} from '../models/user.model'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {groupBy} from '../utils/group-by'
import {openConfirmationDialog} from '../shared-dialogs/dialog-open-combinator'
import {MatDialog, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {ConfirmDialogComponent} from '../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {AlertService} from '../services/alert.service'
import {LabworkService} from '../services/labwork.service'
import {LabworkAtom} from '../models/labwork.model'
import {SortPipe} from '../pipe/sort.pipe'
import {AsyncPipe} from '@angular/common'
import {MatButton} from '@angular/material/button'
import {MatInput} from '@angular/material/input'
import {MatOption} from '@angular/material/core'
import {MatSelect} from '@angular/material/select'
import {MatFormField, MatLabel, MatHint} from '@angular/material/form-field'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'

type Participant = Pick<User, 'id' | 'systemId'>

@Component({
    selector: 'lwm-report-card-entry-type-batch-update',
    templateUrl: './report-card-entry-type-batch-update.component.html',
    styleUrls: ['./report-card-entry-type-batch-update.component.scss'],
    imports: [
        AbstractHeaderComponent,
        ReactiveFormsModule,
        FormsModule,
        MatDialogContent,
        MatFormField,
        MatLabel,
        MatSelect,
        MatOption,
        MatInput,
        MatHint,
        MatDialogActions,
        MatButton,
        AsyncPipe,
        SortPipe
    ]
})
export class ReportCardEntryTypeBatchUpdateComponent {
    private readonly currentUser = inject(UserContext).currentUser
    private readonly entryTypeService = inject(ReportCardEntryTypeService)
    private readonly labworkService = inject(LabworkService)
    private readonly assignmentEntryService = inject(AssignmentEntriesService)
    private readonly reportCardEntryService = inject(ReportCardEntryService)
    private readonly route = inject(ActivatedRoute)
    private readonly dialog = inject(MatDialog)
    private readonly alertService = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    private readonly attTrue = 'Anwesend'
    private readonly certTrue = 'Bestanden'
    private readonly suppTrue = 'Erhalten'
    private readonly attFalse = 'nicht anwesend'
    private readonly certFalse = 'nicht bestanden'
    private readonly suppFalse = 'nicht erhalten'

    private readonly labworkId: string
    private readonly courseId: string
    readonly assignmentEntries: Observable<AssignmentEntry[]>
    readonly students: Observable<Participant[]>
    readonly labwork: Observable<LabworkAtom>

    readonly formGroup: FormGroup
    readonly assignmentEntryFc: FormControl
    readonly entryTypeFc: FormControl
    readonly entryTypeValueFc: FormControl
    readonly studentsFc: FormControl

    constructor() {
        const p = params(this.route)
        this.labworkId = p.labwork
        this.courseId = p.course

        this.labwork = this.labworkService.get(p.course, p.labwork)
        this.assignmentEntries = this.assignmentEntryService.getAll(p.course, p.labwork)
        this.students = this.reportCardEntryService.students(p.course, p.labwork)

        this.assignmentEntryFc = new FormControl(undefined, Validators.required)
        this.entryTypeFc = new FormControl(undefined, Validators.required)
        this.studentsFc = new FormControl(undefined, Validators.required)
        this.entryTypeValueFc = new FormControl(undefined, Validators.required)
        this.formGroup = new FormGroup({
            assignment: this.assignmentEntryFc,
            entryType: this.entryTypeFc,
            entryTypeValue: this.entryTypeValueFc,
            students: this.studentsFc
        })
    }

    entryTypes = () => (this.assignmentEntryFc.value as AssignmentEntry).types

    entryTypeIsBool = (): boolean => {
        switch ((this.entryTypeFc.value as AssignmentEntryType).entryType) {
            case 'Anwesenheitspflichtig':
            case 'Testat':
            case 'Zusatzleistung':
                return true
        }

        return false
    }

    entryTypeValues = () => {
        switch ((this.entryTypeFc.value as AssignmentEntryType).entryType) {
            case 'Anwesenheitspflichtig':
                return [this.attTrue, this.attFalse]
            case 'Testat':
                return [this.certTrue, this.certFalse]
            case 'Zusatzleistung':
                return [this.suppTrue, this.suppFalse]
        }

        return undefined
    }

    valueOfEntryType = (): boolean | number => {
        const value = this.entryTypeValueFc.value

        switch (value) {
            case this.attTrue:
            case this.certTrue:
            case this.suppTrue:
                return true
            case this.attFalse:
            case this.certFalse:
            case this.suppFalse:
                return false
        }

        return +value
    }

    sortAssignmentEntries = (a: AssignmentEntry, b: AssignmentEntry): number => a.index - b.index

    onSubmit = (students: Participant[]) => {
        this.validateStudents(students)
    }

    private validateStudents = (students: Participant[]) => {
        const normalize = (id: string) => id.trim().toLowerCase()
        const gmids = (this.studentsFc.value as string).split(',').map(normalize)
        const bySystemId = groupBy(students, student => normalize(student.systemId))
        const ambiguous = gmids.find(gmid => (bySystemId.get(gmid)?.length ?? 0) > 1)
        if (ambiguous !== undefined) {
            this.alertService.reportError(new Error(`GMID ${ambiguous} ist nicht eindeutig. Keine Abnahmen vergeben.`))
            return
        }
        const [valid, invalid] = partitionWith(gmids, gmid => bySystemId.get(gmid)?.[0])
        const grader = this.currentUser()?.id
        if (valid.some(student => student.id === grader)) {
            this.alertService.reportError(
                new Error('Selbstbewertung ist nicht erlaubt. Bitte die eigene GMID entfernen.')
            )
            return
        }

        if (valid.length === 0) {
            ConfirmDialogComponent.instance(this.dialog, {
                title: 'Keine validen Studierende gefunden',
                body: {
                    kind: 'text',
                    value: `Folgende Studierenden wurden nicht gefunden: ${invalid.join(',')}. Bitte darauf achten, dass es sich um das richtige Praktikum handelt`
                }
            })
            return
        }

        if (invalid.length > 0) {
            const dialogRef = ConfirmDialogComponent.instance(this.dialog, {
                title: 'Fehlerhafte Studierende',
                body: {
                    kind: 'text',
                    value: `Folgende Studierenden wurden nicht gefunden: ${invalid.join(',')}. Bitte darauf achten, dass es sich um das richtige Praktikum handelt. Trotzdem mit den anderen ${valid.length} fortfahren?`
                }
            })

            this.go(openConfirmationDialog(dialogRef, () => this.update(valid)))
        } else {
            this.go(this.update(valid))
        }
    }

    private go = ($: Observable<number>) =>
        $.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(number =>
            this.alertService.reportSuccess(`${number} Einträge aktualisiert`)
        )

    private update = (students: Participant[]): Observable<number> =>
        this.entryTypeService.updateMany(
            this.courseId,
            this.labworkId,
            students.map(_ => _.id),
            (this.assignmentEntryFc.value as AssignmentEntry).id,
            (this.entryTypeFc.value as AssignmentEntryType).entryType,
            this.valueOfEntryType()
        )

    isValidForm = () => this.formGroup.valid

    headerTitle = (labwork: LabworkAtom): string =>
        `Abnahmen vergeben in ${labwork.label} (${labwork.semester.abbreviation})`
}
