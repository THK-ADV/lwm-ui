import {autocomplete, dialogForm, textArea, textField, toggle} from '../shared-dialogs/forms/form.input'
import {DialogMode} from '../shared-dialogs/dialog.mode'
import {Component, DestroyRef, computed, inject} from '@angular/core'
import {rxResource, takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop'
import {ActivatedRoute, RouterLink} from '@angular/router'
import {groupBy} from '../utils/group-by'
import {CourseService} from '../services/course.service'
import {SemesterService} from '../services/semester.service'
import {Semester} from '../models/semester.model'
import {MatDialog} from '@angular/material/dialog'
import {LabworkService, LabworkWithApplications} from '../services/labwork.service'
import {LabworkProtocol} from '../models/labwork.model'
import {AlertService} from '../services/alert.service'
import {dateOrderingDESC} from '../utils/functions'
import {Degree} from '../models/degree.model'
import {DegreeService} from '../services/degree.service'
import {openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {UserContext} from '../security/user-context'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {labworkViews} from '../labwork-header/labwork-header.component'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton, MatIconButton} from '@angular/material/button'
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
        MatButton,
        MatIconButton,
        MatIcon,
        MatTooltip,
        RouterLink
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
    protected readonly views = labworkViews

    // A single unknown count makes the total unknown.
    protected summaryOf({labworks}: {labworks: LabworkWithApplications[]}) {
        const total = labworks.reduce<number | null>(
            (sum, {applications}) => (sum === null || applications === null ? null : sum + applications),
            0
        )
        const count = labworks.length === 1 ? '1 Praktikum' : `${labworks.length} Praktika`
        return total === null ? count : `${count} mit ${total} Anmeldungen`
    }

    protected applicationsOf({applications}: LabworkWithApplications) {
        if (applications === null) return 'Anzahl der Anmeldungen nicht verfügbar'
        return applications === 1 ? '1 Anmeldung' : `${applications} Anmeldungen`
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
