import {Component, DestroyRef, OnInit, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {EMPTY, Observable} from 'rxjs'
import {LabworkApplicationAtom, LabworkApplicationProtocol} from '../models/labwork.application.model'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {ActivatedRoute} from '@angular/router'
import {fetchLabwork$, formatUser} from '../utils/component.utils'
import {LabworkService} from '../services/labwork.service'
import {format} from '../utils/lwmdate-adapter'
import {UserService} from '../services/user.service'
import {hasAnyRole, isAdmin} from '../utils/role-checker'
import {UserRole} from '../models/role.model'
import {userAuths} from '../security/user-authority-resolver'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {MatDialog} from '@angular/material/dialog'
import {MatTableDataSource} from '@angular/material/table'
import {openDialogFromPayload, subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {FormOutputData, FormPayload} from '../shared-dialogs/create-update/create-update-dialog.component'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../shared-dialogs/dialog.mode'
import {isUniqueEntity} from '../models/unique.entity.model'
import {LabworkAtom} from '../models/labwork.model'
import {FormInput} from '../shared-dialogs/forms/form.input'
import {FormInputString} from '../shared-dialogs/forms/form.input.string'
import {FormInputOption} from '../shared-dialogs/forms/form.input.option'
import {User} from '../models/user.model'
import {invalidChoiceKey} from '../utils/form.validator'
import {withCreateProtocol} from '../models/protocol.model'
import {subscribe, propertyOf} from '../utils/functions'
import {addToDataSource, removeFromDataSource, updateDataSource} from '../shared-dialogs/dataSource.update'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {AlertService} from '../services/alert.service'
import {initiateDownloadWithDefaultFilenameSuffix} from '../xls-download/xls-download'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {AbstractTableComponent} from '../abstract-table/abstract-table.component'

@Component({
    selector: 'lwm-labwork-application',
    templateUrl: './labwork-application.component.html',
    styleUrls: ['./labwork-application.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class LabworkApplicationComponent implements OnInit {
    private readonly labworkApplicationService = inject(LabworkApplicationService)
    private readonly labworkService = inject(LabworkService)
    private readonly userService = inject(UserService)
    private readonly route = inject(ActivatedRoute)
    private readonly dialog = inject(MatDialog)
    private readonly alert = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    readonly headerTitle = signal('Anmeldungen')
    columns: TableHeaderColumn[]
    tableContent: (model: Readonly<LabworkApplicationAtom>, attr: string) => string
    readonly applications$ = signal<Observable<LabworkApplicationAtom[]>>(EMPTY)
    filterPredicate: (data: LabworkApplicationAtom, filter: string) => boolean

    readonly canCreateOrUpdate = signal(false)
    readonly canDownloadApplicants = signal(false)

    readonly labwork = signal<LabworkAtom | undefined>(undefined)
    private dataSource!: MatTableDataSource<LabworkApplicationAtom>

    constructor() {
        this.columns = [
            {attr: 'applicant.lastname', title: 'Student'},
            {attr: 'friends', title: 'Partnerwunsch'},
            {attr: 'lastModified', title: 'Datum'}
        ]
        this.tableContent = (app, attr) => {
            switch (attr) {
                case 'applicant.lastname':
                    return formatUser(app.applicant)
                case 'friends':
                    return app.friends.map(f => f.systemId).join(', ')
                case 'lastModified':
                    return format(app.lastModified, 'dd.MM.yyyy - HH:mm') + ' Uhr'
                default:
                    return propertyOf(app, attr)
            }
        }
        this.filterPredicate = (app, filter) =>
            app.applicant.systemId.toLowerCase().includes(filter) ||
            app.applicant.lastname.toLowerCase().includes(filter) ||
            app.applicant.firstname.toLowerCase().includes(filter) ||
            app.friends.some(f => f.systemId.toLowerCase().includes(filter)) ||
            format(app.lastModified, 'dd.MM.yyyy - HH:mm').includes(filter)
    }

    ngOnInit(): void {
        subscribe(fetchLabwork$(this.route, this.labworkService).pipe(takeUntilDestroyed(this.destroyRef)), lab => {
            this.labwork.set(lab)
            this.headerTitle.update(t => t + ` für ${lab.label}`)
            const isCM = hasAnyRole(userAuths(this.route), UserRole.courseManager, UserRole.admin)
            this.canCreateOrUpdate.set(!lab.published && isCM)
            this.canDownloadApplicants.set(isCM)
            this.applications$.set(this.labworkApplicationService.getAllByLabwork(lab.course.id, lab.id))
        })
    }

    actions = (): ActionType[] => {
        const actions: ActionType[] = []

        if (this.canCreateOrUpdate()) {
            actions.push({type: 'create', label: undefined})
        }

        if (this.canDownloadApplicants()) {
            actions.push({type: 'download', label: undefined})
        }

        return actions
    }

    initDataSource = (ds: MatTableDataSource<LabworkApplicationAtom>) =>
        this.dataSource = ds

    onAction = (event: LWMActionType) => {
        switch (event) {
            case 'create':
                this.create()
                break
            case 'download':
                this.download()
                break
            default:
                break
        }
    }

    private create = () => {
        subscribe(
            this.openUpdateDialog(this.empty(), p => this.labworkApplicationService.createForOther(this.courseId(), p)).pipe(takeUntilDestroyed(this.destroyRef)),
            addToDataSource(this.dataSource, this.alert)
        )
    }

    private download = () => {
        const labwork = this.loadedLabwork()
        subscribe(this.labworkApplicationService.download(this.courseId(), labwork.id).pipe(takeUntilDestroyed(this.destroyRef)), blob => {
            initiateDownloadWithDefaultFilenameSuffix('Anmeldungen', labwork, blob)
        })
    }

    onEdit = (app: LabworkApplicationAtom) => {
        subscribe(
            this.openUpdateDialog(app, p => this.labworkApplicationService.updateForOther(this.courseId(), p, app.id)).pipe(takeUntilDestroyed(this.destroyRef)),
            u => updateDataSource(this.dataSource, this.alert)(u, (lhs, rhs) => lhs.id === rhs.id)
        )
    }

    // only called from actions which are reachable after the labwork has been loaded
    private loadedLabwork = (): LabworkAtom =>
        this.labwork()!

    private courseId = () =>
        this.loadedLabwork().course.id

    private empty = (): LabworkApplicationProtocol =>
        ({applicant: '', labwork: '', friends: []})

    private openUpdateDialog = (
        app: LabworkApplicationProtocol | LabworkApplicationAtom,
        andThen: (b: LabworkApplicationProtocol) => Observable<LabworkApplicationAtom>
    ) => {
        const isModel = isUniqueEntity(app)
        const mode = isModel ? DialogMode.edit : DialogMode.create

        const inputData = (): FormInput[] => {
            const makeRequest = () => {
                if (isAdmin(userAuths(this.route))) { // Admins can apply any students to a labwork. This is an exception!
                    return this.userService.getAllWithFilter({attribute: 'status', value: 'student'})
                } else {
                    return this.userService.getAllWithFilter({attribute: 'status', value: 'student'}, {
                        attribute: 'degree',
                        value: this.loadedLabwork().degree.id
                    })
                }
            }

            const fellowStudents$ = makeRequest()

            const friendFormInputAt = (i: 0 | 1) => {
                const controlName = i === 0 ? 'friends1' : 'friends2'

                if (isUniqueEntity(app) && app.friends.length >= i + 1) {
                    return new FormInputOption<User>(
                        controlName,
                        invalidChoiceKey,
                        false,
                        formatUser,
                        fellowStudents$,
                        0,
                        opts => opts.find(_ => _.id === app.friends[i].id)
                    )
                } else {
                    return new FormInputOption<User>(
                        controlName,
                        invalidChoiceKey,
                        false,
                        formatUser,
                        fellowStudents$,
                        0
                    )
                }
            }

            return [
                {
                    formControlName: 'applicant',
                    displayTitle: 'Student',
                    isDisabled: isModel,
                    data: isUniqueEntity(app) ?
                        new FormInputString(formatUser(app.applicant)) :
                        new FormInputOption<User>('applicant', invalidChoiceKey, true, formatUser, fellowStudents$)
                },
                {
                    formControlName: 'friends1',
                    displayTitle: 'Partnerwunsch 1 (Optional)',
                    isDisabled: false,
                    data: friendFormInputAt(0)
                },
                {
                    formControlName: 'friends2',
                    displayTitle: 'Partnerwunsch 2 (Optional)',
                    isDisabled: false,
                    data: friendFormInputAt(1)
                }
            ]
        }

        const makeProtocol = (output: FormOutputData[], existing?: LabworkApplicationAtom): LabworkApplicationProtocol => {
            return withCreateProtocol(output, this.empty(), p => {
                p.labwork = this.loadedLabwork().id
                p.applicant = existing?.applicant?.id ?? p.applicant
                p.friends = [propertyOf(p, 'friends1'), propertyOf(p, 'friends2')].filter(f => f !== '' && f !== 'undefined')
                return p
            })
        }

        const payload: FormPayload<LabworkApplicationProtocol> = {
            headerTitle: dialogTitle(mode, 'Anmeldung'),
            submitTitle: dialogSubmitTitle(mode),
            data: inputData(),
            makeProtocol: output => makeProtocol(output, isUniqueEntity(app) ? app : undefined)
        }

        return openDialogFromPayload(this.dialog, payload, andThen)
    }

    onDelete = (app: LabworkApplicationAtom) => {
        const updateUI = (x: LabworkApplicationAtom) =>
            removeFromDataSource(this.dataSource, this.alert)(_ => _.id === x.id)

        const dialogRef = DeleteDialogComponent.instance(
            this.dialog,
            {label: `Anmeldung von ${formatUser(app.applicant)}`, id: app.id}
        )

        subscribeDeleteDialog(
            dialogRef,
            id => this.labworkApplicationService.deleteForOther(this.courseId(), id),
            updateUI,
            this.alert.reportError,
            this.destroyRef
        )
    }
}
