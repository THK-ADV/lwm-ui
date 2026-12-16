import {Component, DestroyRef, computed, inject} from '@angular/core'
import {rxResource, takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {LabworkApplication} from '../models/labwork.application.model'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {ActivatedRoute} from '@angular/router'
import {formatUser} from '../utils/component.utils'
import {LabworkService} from '../services/labwork.service'
import {format} from '../utils/lwmdate-adapter'
import {hasAnyRole} from '../utils/role-checker'
import {UserRole} from '../models/role.model'
import {UserContext} from '../security/user-context'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {MatDialog} from '@angular/material/dialog'
import {openDialog, subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {ApplicationDialogComponent} from '../application-dialog/application-dialog.component'
import {propertyOf} from '../utils/functions'
import {editableRows} from '../abstract-table/editable-rows'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {AlertService} from '../services/alert.service'
import {initiateDownloadWithDefaultFilenameSuffix} from '../xls-download/xls-download'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {AbstractTableComponent} from '../abstract-table/abstract-table.component'

@Component({
    selector: 'lwm-labwork-application',
    templateUrl: './labwork-application.component.html',
    styleUrls: ['./labwork-application.component.scss'],
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class LabworkApplicationComponent {
    private readonly labworkApplicationService = inject(LabworkApplicationService)
    private readonly labworkService = inject(LabworkService)
    private readonly user = inject(UserContext)
    private readonly route = inject(ActivatedRoute)
    private readonly dialog = inject(MatDialog)
    private readonly alert = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    private readonly params = toSignal(this.route.paramMap, {requireSync: true})
    readonly labwork = rxResource({
        params: this.params,
        stream: ({params}) => this.labworkService.get(params.get('cid')!, params.get('lid')!)
    })
    readonly rows = editableRows(() => {
        const params = this.params()
        return this.labworkApplicationService.getAllByLabwork(params.get('cid')!, params.get('lid')!)
    })
    readonly canDownloadApplicants = computed(
        () => this.labwork.hasValue() && hasAnyRole(this.user.authorities(), UserRole.courseManager, UserRole.admin)
    )
    readonly canCreateOrUpdate = computed(() => this.canDownloadApplicants() && !this.labwork.value()?.published)

    readonly columns: TableHeaderColumn[]
    readonly tableContent: (model: Readonly<LabworkApplication>, attr: string) => string
    readonly filterPredicate: (data: LabworkApplication, filter: string) => boolean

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

    readonly actions = computed(() => {
        const actions: ActionType[] = []

        if (this.canCreateOrUpdate()) {
            actions.push({type: 'create'})
        }

        if (this.canDownloadApplicants()) {
            actions.push({type: 'download'})
        }

        return actions
    })

    onAction(action: LWMActionType) {
        if (action === 'create') this.onEdit()
        if (action === 'download') {
            const labwork = this.labwork.value()!
            this.labworkApplicationService
                .download(labwork.course.id, labwork.id)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe(blob => initiateDownloadWithDefaultFilenameSuffix('Anmeldungen', labwork, blob))
        }
    }

    onEdit(existing?: LabworkApplication) {
        const labwork = this.labwork.value()!
        const dialog = ApplicationDialogComponent.open(this.dialog, {
            mode: 'staff',
            labwork,
            existing,
            admin: this.user.isAdmin()
        })
        openDialog(dialog, body =>
            existing
                ? this.labworkApplicationService.updateForOther(labwork.course.id, body, existing.id)
                : this.labworkApplicationService.createForOther(labwork.course.id, body)
        )
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(saved => {
                if (this.labwork.value()?.id !== labwork.id) return
                if (existing) this.rows.update(saved)
                else this.rows.add(saved)
            })
    }

    onDelete = (app: LabworkApplication) => {
        const courseId = this.labwork.value()!.course.id
        const dialogRef = DeleteDialogComponent.instance(this.dialog, {
            label: `Anmeldung von ${formatUser(app.applicant)}`,
            id: app.id
        })

        subscribeDeleteDialog(
            dialogRef,
            id => this.labworkApplicationService.deleteForOther(courseId, id),
            this.rows.remove,
            this.alert.reportError,
            this.destroyRef
        )
    }
}
