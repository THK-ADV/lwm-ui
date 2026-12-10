import {Component, OnDestroy, OnInit, ViewChild} from '@angular/core'
import {ActivatedRoute, Router} from '@angular/router'
import {groupBy, map, mergeAll, switchMap, tap, toArray} from 'rxjs/operators'
import {CourseService} from '../services/course.service'
import {identity, merge, Observable, of, Subscription, zip} from 'rxjs'
import {CourseAtom} from '../models/course.model'
import {SemesterService} from '../services/semester.service'
import {Semester} from '../models/semester.model'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {MatDialog} from '@angular/material/dialog'
import {MatSort, MatSortHeader} from '@angular/material/sort'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {nestedObjectSortingDataAccessor} from '../utils/sort'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {LabworkService} from '../services/labwork.service'
import {Labwork, LabworkAtom, LabworkProtocol} from '../models/labwork.model'
import {AlertService} from '../services/alert.service'
import {_groupBy, dateOrderingDESC, isEmpty, subscribe} from '../utils/functions'
import {addToDataSource, removeFromDataSource, updateDataSource} from '../shared-dialogs/dataSource.update'
import {FormOutputData, FormPayload} from '../shared-dialogs/create-update/create-update-dialog.component'
import {isUniqueEntity} from '../models/unique.entity.model'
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
    LWMAction,
    LWMActionType,
    reportCardEntryTypeAction
} from '../table-action-button/lwm-actions'
import {openDialog, openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {userAuths} from '../security/user-authority-resolver'
import {isAdmin, isCourseManager} from '../utils/role-checker'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {AsyncPipe, KeyValuePipe} from '@angular/common'
import {TableActionButtonComponent} from '../table-action-button/table-action-button.component'
import {MatIcon} from '@angular/material/icon'
import {NgInitDirective} from '../directives/ng-init.directive'
import {MatAccordion, MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelDescription, MatExpansionPanelContent} from '@angular/material/expansion'
import {CourseDetailComponent} from '../course-detail/course-detail.component'

interface LabworkWithApplications {
    labwork: LabworkAtom
    semester: Semester
    applications: number
}

interface GroupedLabwork {
    key: string
    value: LabworkWithApplications[]
}

@Component({
    selector: 'app-course.detail',
    templateUrl: './labworks.component.html',
    styleUrls: ['./labworks.component.scss'],
    standalone: true,
    imports: [CourseDetailComponent, AbstractHeaderComponent, MatAccordion, MatExpansionPanel, NgInitDirective, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelDescription, MatExpansionPanelContent, MatTable, MatSort, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatSortHeader, MatCellDef, MatCell, MatIcon, TableActionButtonComponent, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, AsyncPipe, KeyValuePipe]
})
export class LabworksComponent implements OnInit, OnDestroy {

    readonly columns: TableHeaderColumn[] = [
        {attr: 'labwork.label', title: 'Bezeichnung'},
        {attr: 'applications', title: 'Anmeldungen'},
        {attr: 'labwork.subscribable', title: 'Anmeldbar'},
        {attr: 'labwork.published', title: 'Veröffentlicht'}
    ]

    labworkActions: LWMAction[]
    hasPermission: Readonly<boolean>

    course$: Observable<CourseAtom>
    currentSemester$: Observable<Semester>
    groupedLabworks$: Observable<GroupedLabwork>

    readonly displayedColumns: string[]
    readonly dataSource = new MatTableDataSource<LabworkWithApplications>()

    private subs: Subscription[]

    private static empty(): LabworkProtocol {
        return {label: '', description: '', semester: '', course: '', degree: '', subscribable: false, published: false}
    }

    @ViewChild(MatSort) set matSort(ms: MatSort) { // MatSort hasStatus undefined if data hasStatus loaded asynchronously
        this.dataSource.sort = ms
    }

    constructor(
        private readonly dialog: MatDialog,
        private readonly alertService: AlertService,
        private readonly route: ActivatedRoute,
        private readonly courseService: CourseService,
        private readonly semesterService: SemesterService,
        private readonly labworkService: LabworkService,
        private readonly labworkApplicationService: LabworkApplicationService,
        private readonly degreeService: DegreeService,
        private readonly router: Router
    ) {
        this.hasPermission = false
        this.displayedColumns = this.columns.map(c => c.attr).concat('action')
        this.subs = []
        this.labworkActions = []
        this.dataSource.sortingDataAccessor = nestedObjectSortingDataAccessor
    }

    // TODO a) group results in backend
    // TODO b) fetch applications on demand via $lapps | async
    ngOnInit() {
        this.currentSemester$ = this.semesterService.current()

        this.course$ = this.route.paramMap.pipe(
            switchMap(params => this.courseService.get(params.get('cid') || '')),
            tap(course => {
                this.setupPermissionChecks(course.id)

                const labworksWithApps$ = this.labworkService.getAll(course.id).pipe(
                    switchMap(ls => {
                        return ls.map(l => zip(this.labworkApplicationService.count(l.course.id, l.id), of(l)))
                    }),
                    mergeAll(),
                    map(x => ({labwork: x[1], apps: x[0]})),
                    groupBy(z => z.labwork.semester),
                    switchMap(group => zip(group.pipe(map(identity)), of(group.key))),
                )

                this.groupedLabworks$ = merge(labworksWithApps$).pipe(
                    toArray(),
                    map(xs => {
                        const values: LabworkWithApplications[] = xs
                            .map(x => ({semester: x[1], labwork: x[0].labwork, applications: x[0].apps}))
                            .sort((a, b) => a.labwork.label.localeCompare(b.labwork.label))

                        return values
                    }),
                    map(xs => _groupBy(xs, x => x.semester.id))
                )
            })
        )
    }

    ngOnDestroy(): void {
        this.subs.forEach(s => s.unsubscribe())
    }

    updateCourse = (c: Readonly<CourseAtom>) =>
        this.course$ = of(c)

    private setupPermissionChecks = (courseId: string) => {
        this.labworkActions = []
        const mandatory = [
            chainAction(),
            labworkApplicationAction(),
            groupAction(),
            graduatesAction(),
            chartAction(),
            reportCardEntryTypeAction(),
        ]

        const auths = userAuths(this.route)
        const isCM = isCourseManager(auths, courseId)
        const isA = isAdmin(auths)

        this.hasPermission = isCM || isA

        if (isA) {
            this.labworkActions = mandatory.concat(editAction(), deleteAction())
        } else if (isCM) {
            this.labworkActions = mandatory.concat(editAction())
        } else {
            this.labworkActions = mandatory
        }
    }

    semesterSortingFn = (lhs: GroupedLabwork, rhs: GroupedLabwork): number => {
        if (isEmpty(lhs.value) && isEmpty(rhs.value)) {
            return 0
        }

        return dateOrderingDESC(lhs.value[0].semester.start, rhs.value[0].semester.start)
    }

    sumApplications = (lwas: LabworkWithApplications[]): number => {
        return lwas.reduce((acc, v) => acc + v.applications, 0)
    }

    reloadDataSource = (lwas: LabworkWithApplications[]) => {
        this.dataSource.data = lwas
    }

    onSelect = (lwa: LabworkWithApplications) => {
        this.onAction('chain', lwa.labwork)
    }

    onAction = (action: LWMActionType, labwork: LabworkAtom) => {
        switch (action) {
            case 'edit':
                this.edit(labwork)
                break
            case 'delete':
                this.delete(labwork)
                break
            case 'chain':
            case 'groups':
            case 'graduates':
            case 'applications':
            case 'reportCardEntryType':
                this.routeTo(action, labwork)
                break
            case 'chart':
                this.showStatistic(labwork.semester)
                break
            default:
                break
        }
    }

    private routeTo = (action: LWMActionType, labwork: LabworkAtom) =>
        this.router.navigate(['labworks', labwork.id, action], {relativeTo: this.route})

    private delete = (labwork: LabworkAtom) => {
        const dialogRef = DeleteDialogComponent
            .instance(this.dialog, {label: `${labwork.label} - ${labwork.semester.abbreviation}`, id: labwork.id})

        this.subs.push(subscribe(
            openDialog(dialogRef, id => this.labworkService.delete(labwork.course.id, id)),
            this.afterDelete.bind(this)
        ))
    }

    private edit = (labwork: LabworkAtom) => {
        this.openUpdateDialog(
            labwork,
            labwork.course.id,
            p => this.labworkService.update(labwork.course.id, p, labwork.id)
        )
    }

    private afterDelete = (labwork: Labwork) => {
        removeFromDataSource(this.dataSource, this.alertService)(lwa => lwa.labwork.id === labwork.id)
    }

    private openUpdateDialog = (data: LabworkAtom | LabworkProtocol, courseId: string, performUpdate: (p: LabworkProtocol) => Observable<LabworkAtom>) => {
        const isModel = isUniqueEntity(data)
        const mode = isModel ? DialogMode.edit : DialogMode.create
        const inputData: FormInput[] = this.makeFormInputData(data)

        const payload: FormPayload<LabworkProtocol> = {
            headerTitle: dialogTitle(mode, 'Praktikum'),
            submitTitle: dialogSubmitTitle(mode),
            data: inputData, // TODO maybe we should merge withCreateProtocol with makeProtocol and give the user the chance to catch up with disabled updates. since they are always used together. don't they?
            makeProtocol: output => this.commitProtocol(output, courseId, isUniqueEntity(data) ? data : undefined),
        }

        const s = subscribe(
            openDialogFromPayload(this.dialog, payload, performUpdate),
            l => {
                const lwa = {labwork: l, semester: l.semester, applications: 0}
                return isModel ?
                    updateDataSource(this.dataSource, this.alertService)(lwa, (lhs, rhs) => lhs.labwork.id === rhs.labwork.id) :
                    addToDataSource(this.dataSource, this.alertService)(lwa)
            }
        )

        this.subs.push(s)
    }

    private commitProtocol = (updatedOutput: FormOutputData[], courseId: string, existing?: LabworkAtom) =>
        withCreateProtocol(updatedOutput, LabworksComponent.empty(), p => {
            p.course = courseId
            p.semester = existing?.semester?.id ?? p.semester
            p.degree = existing?.degree?.id ?? p.degree
        })

    private makeFormInputData(labwork: LabworkAtom | LabworkProtocol): FormInput[] {
        const isModel = isUniqueEntity(labwork)

        const inputs = [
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
                isDisabled: isModel,
                data: isUniqueEntity(labwork) ?
                    new FormInputString(labwork.semester.label) :
                    new FormInputOption<Semester>('semester', invalidChoiceKey, true, semester => semester.label, this.semesterService.getAll())
            },
            {
                formControlName: 'degree',
                displayTitle: 'Studiengang',
                isDisabled: isModel,
                data: isUniqueEntity(labwork) ?
                    new FormInputString(labwork.degree.label) :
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

        return inputs.filter(i => !(!isModel && i.formControlName === 'course'))
    }

    canCreate = (): ActionType[] =>
        this.hasPermission ? [{type: 'create', label: undefined},] : []

    // TODO labworks are currently always added to the selected data source regardless of their semester.
    //  this is a wrong behaviour due to a single data source.
    onCreate = (course: CourseAtom) => {
        this.openUpdateDialog(
            LabworksComponent.empty(),
            course.id,
            p => this.labworkService.create(course.id, p)
        )
    }

    private showStatistic = (semester: Semester) =>
        this.router.navigate([`semesters/${semester.id}/statistics`], {relativeTo: this.route})
}
