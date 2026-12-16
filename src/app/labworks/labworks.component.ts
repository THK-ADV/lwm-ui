import {autocomplete, dialogForm, textArea, textField, toggle} from '../shared-dialogs/forms/form.input'
import {DialogMode} from '../shared-dialogs/dialog.mode'
import {Component, DestroyRef, computed, inject} from '@angular/core'
import {rxResource, takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop'
import {ActivatedRoute, Router} from '@angular/router'
import {groupBy} from '../utils/group-by'
import {CourseService} from '../services/course.service'
import {SemesterService} from '../services/semester.service'
import {Semester} from '../models/semester.model'
import {MatDialog} from '@angular/material/dialog'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {LabworkService, LabworkWithApplications} from '../services/labwork.service'
import {LabworkAtom, LabworkProtocol} from '../models/labwork.model'
import {AlertService} from '../services/alert.service'
import {dateOrderingDESC} from '../utils/functions'
import {Degree} from '../models/degree.model'
import {DegreeService} from '../services/degree.service'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {openDialog, openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {UserContext} from '../security/user-context'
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
        CourseDetailComponent,
        AbstractHeaderComponent,
        MatExpansionModule,
        LabworkSemesterDirective,
        MatTableModule,
        MatSort,
        MatSortHeader,
        MatIcon,
        TableActionButtonComponent
    ]
})
export class LabworksComponent {
    private readonly dialog = inject(MatDialog)
    private readonly alertService = inject(AlertService)
    private readonly user = inject(UserContext)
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
    readonly currentSemester = computed(() => {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        return this.semesters().find(({semester}) => semester.start <= today && semester.end >= today)?.semester.id
    })

    readonly hasPermission = computed(() => this.user.canManageCourse(this.courseId()))
    readonly labworkActions = computed(() => {
        const actions: LWMActionType[] = [
            'chain',
            'applications',
            'groups',
            'graduates',
            'chart',
            'reportCardEntryType'
        ]
        if (this.hasPermission()) actions.push('edit')
        if (this.user.isAdmin()) actions.push('delete')
        return actions
    })

    onAction = (action: LWMActionType, labwork: LabworkWithApplications) => {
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
                void this.router.navigate(['labworks', labwork.id, action], {relativeTo: this.route})
                break
            case 'chart':
                void this.router.navigate(['semesters', labwork.semester.id, 'statistics'], {relativeTo: this.route})
                break
            default:
                break
        }
    }

    private delete = (labwork: LabworkAtom) => {
        const dialogRef = DeleteDialogComponent.instance(this.dialog, {
            label: `${labwork.label} - ${labwork.semester.abbreviation}`,
            id: labwork.id
        })

        openDialog(dialogRef, id => this.labworkService.delete(labwork.course.id, id))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(deleted => {
                if (this.courseId() !== labwork.course.id) return
                this.labworks.update(rows => rows?.filter(l => l.id !== deleted.id))
                this.alertService.reportSuccess(`Praktikum „${labwork.label}“ gelöscht.`)
            })
    }

    openUpdateDialog(existing?: LabworkWithApplications) {
        const courseId = this.courseId()
        const mode = existing ? DialogMode.edit : DialogMode.create
        const save = (p: LabworkProtocol) =>
            existing ? this.labworkService.update(courseId, p, existing.id) : this.labworkService.create(courseId, p)

        const payload = dialogForm(
            mode,
            'Praktikum',
            {
                label: textField('Bezeichnung', existing?.label),
                description: textArea('Beschreibung', existing?.description),
                semester: autocomplete<Semester>(
                    'Semester',
                    s => s.label,
                    this.semesterService.getAll,
                    existing?.semester
                ),
                degree: autocomplete<Degree>('Studiengang', d => d.label, this.degreeService.getAll, existing?.degree),
                subscribable: toggle('Anmeldbar', existing?.subscribable),
                published: toggle('Veröffentlicht', existing?.published)
            },
            ({semester, degree, ...values}) => ({
                ...values,
                course: courseId,
                semester: semester.id,
                degree: degree.id
            })
        )

        openDialogFromPayload(this.dialog, payload, save)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(saved => {
                if (this.courseId() !== courseId) return
                const row = {...saved, applications: existing ? existing.applications : 0}
                this.labworks.update(rows =>
                    existing ? rows?.map(l => (l.id === row.id ? row : l)) : [...(rows ?? []), row]
                )
                this.alertService.reportSuccess(`Praktikum „${saved.label}“ gespeichert.`)
            })
    }
}
