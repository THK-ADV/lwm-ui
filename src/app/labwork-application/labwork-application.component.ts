import {Component, DestroyRef, computed, inject} from '@angular/core'
import {rxResource, takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {LabworkApplication} from '../models/labwork.application.model'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {ActivatedRoute} from '@angular/router'
import {formatUser} from '../utils/component.utils'
import {LabworkService} from '../services/labwork.service'
import {format} from '../utils/lwmdate-adapter'
import {UserContext} from '../security/user-context'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {MatDialog} from '@angular/material/dialog'
import {openDialog} from '../shared-dialogs/dialog-open-combinator'
import {ApplicationDialogComponent} from '../application-dialog/application-dialog.component'
import {editableRows} from '../abstract-table/editable-rows'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {initiateDownloadWithDefaultFilenameSuffix} from '../xls-download/xls-download'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {AbstractTableComponent} from '../abstract-table/abstract-table.component'

@Component({
    selector: 'lwm-labwork-application',
    templateUrl: './labwork-application.component.html',
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class LabworkApplicationComponent {
    private readonly labworkApplicationService = inject(LabworkApplicationService)
    private readonly labworkService = inject(LabworkService)
    private readonly user = inject(UserContext)
    private readonly route = inject(ActivatedRoute)
    private readonly dialog = inject(MatDialog)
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
        () => this.labwork.hasValue() && this.user.canManageCourse(this.labwork.value().course.id)
    )
    readonly canCreateOrUpdate = computed(() => this.canDownloadApplicants() && !this.labwork.value()?.published)

    readonly columns: TableHeaderColumn[] = [
        {attr: 'applicant.lastname', title: 'Student'},
        {attr: 'friends', title: 'Partnerwunsch'},
        {attr: 'lastModified', title: 'Datum'}
    ]
    readonly tableContent = (app: LabworkApplication, attr: string): string => {
        switch (attr) {
            case 'applicant.lastname':
                return formatUser(app.applicant)
            case 'friends':
                return app.friends.map(f => f.campusId).join(', ')
            default:
                return format(app.lastModified, 'dd.MM.yyyy - HH:mm') + ' Uhr'
        }
    }
    readonly filterPredicate = (app: LabworkApplication, filter: string): boolean =>
        app.applicant.campusId.toLowerCase().includes(filter) ||
        app.applicant.lastname.toLowerCase().includes(filter) ||
        app.applicant.firstname.toLowerCase().includes(filter) ||
        app.friends.some(f => f.campusId.toLowerCase().includes(filter)) ||
        format(app.lastModified, 'dd.MM.yyyy - HH:mm').includes(filter)

    readonly actions = computed(() => {
        const actions: LWMActionType[] = []

        if (this.canCreateOrUpdate()) {
            actions.push('create')
        }

        if (this.canDownloadApplicants()) {
            actions.push('download')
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

        openDialog(dialogRef, id => this.labworkApplicationService.deleteForOther(courseId, id))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(this.rows.remove)
    }
}
