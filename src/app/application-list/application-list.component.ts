import {Component, DestroyRef, computed, inject, input, output, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../models/labwork.model'
import {LabworkApplicationAtom} from '../models/labwork.application.model'
import {mapUndefined, subscribe, voidF} from '../utils/functions'
import {format} from '../utils/lwmdate-adapter'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {openDialog, subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {AlertService} from '../services/alert.service'
import {MatDialog} from '@angular/material/dialog'
import {StudentCreateApplicationComponent} from './student-create-application/student-create-application.component'
import {StudentAtom} from '../models/user.model'
import {MatButton} from '@angular/material/button'

@Component({
    selector: 'lwm-application-list',
    templateUrl: './application-list.component.html',
    styleUrls: ['./application-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatButton]
})
export class ApplicationListComponent {
    private readonly labworkApplicationService = inject(LabworkApplicationService)
    private readonly alert = inject(AlertService)
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    readonly labworks = input.required<LabworkAtom[]>()
    readonly apps = input.required<LabworkApplicationAtom[]>()
    readonly applicant = input.required<StudentAtom>()

    readonly applicationEmitter = output<[
    Readonly<LabworkApplicationAtom>,
    'add' | 'delete' | 'update'
]>()

    // subscribable && !published view and modify
    // !subscribable && !published
    //  -> isApplicant: read only view
    //  -> !isApplicant: no view

    // !subscribable && published no view
    readonly visibleLabworks = computed(() => this.labworks().filter(this.shouldShowApplication))

    private labworkApplication = (labworkId: string): LabworkApplicationAtom | undefined =>
        this.apps().find(x => x.labwork.id === labworkId)

    private shouldShowApplication = (labwork: LabworkAtom) => {
        if (labwork.published) {
            return false
        }

        return labwork.subscribable || this.isApplicant(labwork.id)
    }

    isApplicant = (labworkId: string) =>
        this.apps().some(_ => _.labwork.id === labworkId)

    canModifyApplication = (labwork: LabworkAtom) =>
        labwork.subscribable && !labwork.published

    applicationTimestamp = (labwork: LabworkAtom) =>
        mapUndefined(this.labworkApplication(labwork.id), app => format(app.lastModified, 'dd.MM.yyyy - HH:mm'))

    modifyApplication = (labwork: LabworkAtom) => {
        const app = this.labworkApplication(labwork.id)

        if (!app) {
            return
        }

        const $ = openDialog(
            StudentCreateApplicationComponent.instance(this.dialog, labwork, app.applicant.id, app),
            p => this.labworkApplicationService.updateForSelf(p, app.id)
        )

        subscribe($.pipe(takeUntilDestroyed(this.destroyRef)), _ => this.applicationEmitter.emit([_, 'update']))
    }

    revokeApplication = (labwork: LabworkAtom) => {
        const application = this.labworkApplication(labwork.id)
        if (!application) {
            return
        }

        const dialogData = {label: `Praktikumsanmeldung für ${labwork.label} vom ${this.applicationTimestamp(labwork)}`, id: application.id}
        subscribeDeleteDialog(
            DeleteDialogComponent.instance(this.dialog, dialogData),
            this.labworkApplicationService.deleteForSelf,
            app => this.applicationEmitter.emit([app, 'delete']),
            voidF,
            this.destroyRef
        )
    }

    apply = (labwork: LabworkAtom) => {
        const $ = openDialog(
            StudentCreateApplicationComponent.instance(this.dialog, labwork, this.applicant().id, undefined),
            this.labworkApplicationService.createForSelf
        )

        subscribe($.pipe(takeUntilDestroyed(this.destroyRef)), x => this.applicationEmitter.emit([x, 'add']))
    }
}
