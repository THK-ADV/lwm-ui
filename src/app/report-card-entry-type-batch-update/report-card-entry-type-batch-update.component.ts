import {UserContext} from '../security/user-context'
import {Component, computed, inject, signal} from '@angular/core'
import {rxResource, takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop'
import {ReportCardEntryTypeService} from '../services/report-card-entry-type.service'
import {ActivatedRoute} from '@angular/router'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {finalize, forkJoin, Observable, skip} from 'rxjs'
import {AssignmentEntry, AssignmentEntryType, EntryType} from '../models/assignment-plan.model'
import {FormControl, FormGroup, Validators, ReactiveFormsModule} from '@angular/forms'
import {hasCampusId, User} from '../models/user.model'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {groupBy} from '../utils/group-by'
import {openDialog} from '../shared-dialogs/dialog-open-combinator'
import {MatDialog} from '@angular/material/dialog'
import {ConfirmDialogComponent} from '../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {AlertService} from '../services/alert.service'
import {LabworkService} from '../services/labwork.service'
import {MatButton} from '@angular/material/button'
import {MatInput} from '@angular/material/input'
import {MatOption} from '@angular/material/core'
import {MatSelect} from '@angular/material/select'
import {MatFormField, MatLabel, MatHint} from '@angular/material/form-field'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'

type Participant = Pick<User, 'id' | 'campusId'>

// The other types have points.
const passLabels: Partial<Record<EntryType, [passed: string, failed: string]>> = {
    Anwesenheitspflichtig: ['Anwesend', 'nicht anwesend'],
    Testat: ['Bestanden', 'nicht bestanden'],
    Zusatzleistung: ['Erhalten', 'nicht erhalten']
}

@Component({
    selector: 'lwm-report-card-entry-type-batch-update',
    templateUrl: './report-card-entry-type-batch-update.component.html',
    styleUrls: ['./report-card-entry-type-batch-update.component.scss'],
    imports: [
        AbstractHeaderComponent,
        ReactiveFormsModule,
        MatFormField,
        MatLabel,
        MatSelect,
        MatOption,
        MatInput,
        MatHint,
        MatButton
    ]
})
export class ReportCardEntryTypeBatchUpdateComponent {
    private readonly currentUser = inject(UserContext).currentUser
    private readonly entryTypeService = inject(ReportCardEntryTypeService)
    private readonly labworkService = inject(LabworkService)
    private readonly assignmentEntryService = inject(AssignmentEntriesService)
    private readonly reportCardEntryService = inject(ReportCardEntryService)
    private readonly route = inject(ActivatedRoute)
    private readonly params = toSignal(this.route.paramMap, {requireSync: true})
    private readonly labwork = computed(() => ({course: this.params().get('cid')!, id: this.params().get('lid')!}))
    private readonly dialog = inject(MatDialog)
    private readonly alertService = inject(AlertService)

    readonly data = rxResource({
        params: this.labwork,
        stream: ({params: {course, id}}) =>
            forkJoin({
                labwork: this.labworkService.get(course, id),
                assignmentEntries: this.assignmentEntryService.getAll(course, id),
                students: this.reportCardEntryService.students(course, id)
            })
    })

    readonly assignmentEntryFc = new FormControl<AssignmentEntry | null>(null, Validators.required)
    readonly entryTypeFc = new FormControl<AssignmentEntryType | null>(null, Validators.required)
    readonly entryTypeValueFc = new FormControl<boolean | number | null>(null, Validators.required)
    readonly studentsFc = new FormControl('', {nonNullable: true, validators: Validators.required})
    readonly formGroup = new FormGroup({
        assignment: this.assignmentEntryFc,
        entryType: this.entryTypeFc,
        entryTypeValue: this.entryTypeValueFc,
        students: this.studentsFc
    })
    readonly passLabels = passLabels
    readonly saving = signal(false)

    constructor() {
        // The browser history can lead straight to another labwork.
        this.route.paramMap.pipe(skip(1), takeUntilDestroyed()).subscribe(() => this.formGroup.reset())
    }

    onSubmit = (students: Participant[]) => {
        if (this.saving()) return
        const normalize = (id: string) => id.trim().toLowerCase()
        const campusIds = [...new Set(this.studentsFc.value.split(',').map(normalize))]
        const byCampusId = groupBy(
            students.filter(student => hasCampusId(student.campusId)),
            student => normalize(student.campusId)
        )
        const ambiguous = campusIds.find(campusId => (byCampusId.get(campusId)?.length ?? 0) > 1)
        if (ambiguous !== undefined) {
            this.alertService.reportError(
                new Error(`CampusID ${ambiguous} ist nicht eindeutig. Keine Abnahmen vergeben.`)
            )
            return
        }
        const valid = campusIds.flatMap(campusId => byCampusId.get(campusId) ?? [])
        const invalid = campusIds.filter(campusId => !byCampusId.has(campusId))
        const grader = this.currentUser()?.id
        if (valid.some(student => student.id === grader)) {
            this.alertService.reportError(
                new Error('Selbstbewertung ist nicht erlaubt. Bitte die eigene CampusID entfernen.')
            )
            return
        }

        if (valid.length === 0) {
            ConfirmDialogComponent.instance(this.dialog, {
                title: 'Keine validen Studierende gefunden',
                body: [
                    `Folgende Studierenden wurden nicht gefunden: ${invalid.join(',')}. Bitte darauf achten, dass es sich um das richtige Praktikum handelt`
                ]
            })
            return
        }

        if (invalid.length > 0) {
            const dialogRef = ConfirmDialogComponent.instance(this.dialog, {
                title: 'Fehlerhafte Studierende',
                body: [
                    `Folgende Studierenden wurden nicht gefunden: ${invalid.join(',')}. Bitte darauf achten, dass es sich um das richtige Praktikum handelt. Trotzdem mit den anderen ${valid.length} fortfahren?`
                ]
            })

            this.go(openDialog(dialogRef, () => this.update(valid)))
        } else {
            this.go(this.update(valid))
        }
    }

    // Of two overlapping requests, the older one could be saved last.
    private go = ($: Observable<number>) => {
        this.saving.set(true)
        $.pipe(finalize(() => this.saving.set(false))).subscribe(number =>
            this.alertService.reportSuccess(`${number} Einträge aktualisiert`)
        )
    }

    private update = (students: Participant[]): Observable<number> =>
        this.entryTypeService.updateMany(
            this.labwork().course,
            this.labwork().id,
            students.map(_ => _.id),
            this.assignmentEntryFc.value!.id,
            this.entryTypeFc.value!.entryType,
            this.entryTypeValueFc.value!
        )
}
