import {Component, DestroyRef, computed, inject} from '@angular/core'
import {rxResource, takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop'
import {ActivatedRoute, Router} from '@angular/router'
import {groupBy} from '../utils/group-by'
import {CourseService} from '../services/course.service'
import {SemesterService} from '../services/semester.service'
import {Semester} from '../models/semester.model'
import {MatDialog} from '@angular/material/dialog'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {LabworkService} from '../services/labwork.service'
import {LabworkAtom, LabworkProtocol} from '../models/labwork.model'
import {AlertService} from '../services/alert.service'
import {dateOrderingDESC, subscribe} from '../utils/functions'
import {FormOutputData, FormPayload} from '../shared-dialogs/create-update/create-update-dialog.component'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../shared-dialogs/dialog.mode'
import {invalidChoiceKey} from '../utils/form.validator'
import {withCreateProtocol} from '../models/protocol.model'
import {FormInput} from '../shared-dialogs/forms/form.input'
import {FormInputString, FormInputTextArea} from '../shared-dialogs/forms/form.input.string'
import {FormInputBoolean} from '../shared-dialogs/forms/form.input.boolean'
import {FormInputOption} from '../shared-dialogs/forms/form.input.option'
import {Degree} from '../models/degree.model'
import {DegreeService} from '../services/degree.service'
import {
    chainAction,
    chartAction,
    deleteAction,
    editAction,
    graduatesAction,
    groupAction,
    labworkApplicationAction,
    LWMActionType,
    reportCardEntryTypeAction
} from '../table-action-button/lwm-actions'
import {openDialog, openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {hasCourseManagerPermission, userAuths} from '../security/user-authority-resolver'
import {isAdmin} from '../utils/role-checker'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {LabworkSemesterDirective} from './labwork-semester.directive'
import {MatIcon} from '@angular/material/icon'
import {MatSort, MatSortHeader} from '@angular/material/sort'
import {MatTableModule} from '@angular/material/table'
import {TableActionButtonComponent} from '../table-action-button/table-action-button.component'
import {MatExpansionModule} from '@angular/material/expansion'
import {CourseDetailComponent} from '../course-detail/course-detail.component'

@Component({
    selector: 'app-course.detail',
    templateUrl: './labworks.component.html',
    styleUrls: ['./labworks.component.scss'],
    imports: [
        CourseDetailComponent, AbstractHeaderComponent, MatExpansionModule, LabworkSemesterDirective,
        MatTableModule, MatSort, MatSortHeader, MatIcon, TableActionButtonComponent
    ]
})
export class LabworksComponent {
    private readonly dialog = inject(MatDialog)
    private readonly alertService = inject(AlertService)
    private readonly route = inject(ActivatedRoute)
    private readonly courseService = inject(CourseService)
    private readonly semesterService = inject(SemesterService)
    private readonly labworkService = inject(LabworkService)
    private readonly degreeService = inject(DegreeService)
    private readonly router = inject(Router)
    private readonly destroyRef = inject(DestroyRef)

    private readonly params = toSignal(this.route.paramMap, {requireSync: true})
    private readonly courseId = computed(() => this.params().get('cid')!)
    readonly course = rxResource({
        params: this.courseId,
        stream: ({params}) => this.courseService.get(params)
    })
    readonly currentSemester = rxResource({stream: () => this.semesterService.current()})
    readonly labworks = rxResource({
        params: this.courseId,
        stream: ({params}) => this.labworkService.getAll(params)
    })

    readonly semesters = computed(() => {
        if (!this.labworks.hasValue()) return []
        const groups = groupBy(this.labworks.value(), l => l.semester.id)
        return [...groups.values()]
            .map(rows => ({
                semester: rows[0].semester,
                labworks: rows.sort((a, b) => a.label.localeCompare(b.label))
            }))
            .sort((a, b) => dateOrderingDESC(a.semester.start, b.semester.start))
    })

    readonly hasPermission = computed(() => hasCourseManagerPermission(this.route, this.courseId()))
    readonly labworkActions = computed(() => {
        const actions = [
            chainAction(), labworkApplicationAction(), groupAction(),
            graduatesAction(), chartAction(), reportCardEntryTypeAction()
        ]
        if (this.hasPermission()) actions.push(editAction())
        if (isAdmin(userAuths(this.route))) actions.push(deleteAction())
        return actions
    })

    private static empty(): LabworkProtocol {
        return {label: '', description: '', semester: '', course: '', degree: '', subscribable: false, published: false}
    }

    onAction = (action: LWMActionType, labwork: LabworkAtom) => {
        switch (action) {
            case 'edit':
                this.openUpdateDialog(labwork)
                break
            case 'delete':
                this.delete(labwork)
                break
            case 'chain':
            case 'groups':
            case 'graduates':
            case 'applications':
            case 'reportCardEntryType':
                this.router.navigate(['labworks', labwork.id, action], {relativeTo: this.route})
                break
            case 'chart':
                this.router.navigate(['semesters', labwork.semester.id, 'statistics'], {relativeTo: this.route})
                break
            default:
                break
        }
    }

    private delete = (labwork: LabworkAtom) => {
        const dialogRef = DeleteDialogComponent
            .instance(this.dialog, {label: `${labwork.label} - ${labwork.semester.abbreviation}`, id: labwork.id})

        subscribe(
            openDialog(dialogRef, id => this.labworkService.delete(labwork.course.id, id)).pipe(takeUntilDestroyed(this.destroyRef)),
            deleted => {
                if (this.courseId() !== labwork.course.id) return
                this.labworks.update(rows => rows?.filter(l => l.id !== deleted.id))
                this.alertService.reportSuccess(`Praktikum „${labwork.label}“ gelöscht.`)
            }
        )
    }

    openUpdateDialog(existing?: LabworkAtom) {
        const courseId = this.courseId()
        const mode = existing ? DialogMode.edit : DialogMode.create
        const save = (p: LabworkProtocol) => existing
            ? this.labworkService.update(courseId, p, existing.id)
            : this.labworkService.create(courseId, p)

        const payload: FormPayload<LabworkProtocol> = {
            headerTitle: dialogTitle(mode, 'Praktikum'),
            submitTitle: dialogSubmitTitle(mode),
            data: this.makeFormInputData(existing),
            makeProtocol: output => this.commitProtocol(output, courseId, existing),
        }

        subscribe(
            openDialogFromPayload(this.dialog, payload, save).pipe(takeUntilDestroyed(this.destroyRef)),
            saved => {
                if (this.courseId() !== courseId) return
                this.labworks.update(rows => existing
                    ? rows?.map(l => l.id === saved.id ? saved : l)
                    : [...(rows ?? []), saved])
                this.alertService.reportSuccess(`Praktikum „${saved.label}“ gespeichert.`)
            }
        )
    }

    private commitProtocol = (updatedOutput: FormOutputData[], courseId: string, existing?: LabworkAtom) =>
        withCreateProtocol(updatedOutput, LabworksComponent.empty(), p => {
            p.course = courseId
            p.semester = existing?.semester?.id ?? p.semester
            p.degree = existing?.degree?.id ?? p.degree
        })

    private makeFormInputData(existing?: LabworkAtom): FormInput[] {
        const labwork = existing ?? LabworksComponent.empty()

        return [
            {
                formControlName: 'label',
                displayTitle: 'Bezeichnung',
                isDisabled: false,
                data: new FormInputString(labwork.label)
            },
            {
                formControlName: 'description',
                displayTitle: 'Beschreibung',
                isDisabled: false,
                data: new FormInputTextArea(labwork.description)
            },
            {
                formControlName: 'semester',
                displayTitle: 'Semester',
                isDisabled: !!existing,
                data: existing ?
                    new FormInputString(existing.semester.label) :
                    new FormInputOption<Semester>('semester', invalidChoiceKey, true, semester => semester.label, this.semesterService.getAll())
            },
            {
                formControlName: 'degree',
                displayTitle: 'Studiengang',
                isDisabled: !!existing,
                data: existing ?
                    new FormInputString(existing.degree.label) :
                    new FormInputOption<Degree>('degree', invalidChoiceKey, true, degree => degree.label, this.degreeService.getAll())
            },
            {
                formControlName: 'subscribable',
                displayTitle: 'Anmeldbar',
                isDisabled: false,
                data: new FormInputBoolean(labwork.subscribable)
            },
            {
                formControlName: 'published',
                displayTitle: 'Veröffentlicht',
                isDisabled: false,
                data: new FormInputBoolean(labwork.published)
            }
        ]
    }
}
