import {Component, DestroyRef, computed, inject, input, linkedSignal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../models/labwork.model'
import {LabworkApplicationAtom} from '../models/labwork.application.model'
import {firstByKey} from '../utils/group-by'
import {subscribe, voidF} from '../utils/functions'
import {format} from '../utils/lwmdate-adapter'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {openDialog, subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {MatDialog} from '@angular/material/dialog'
import {ApplicationDialogComponent} from '../application-dialog/application-dialog.component'
import {StudentAtom} from '../models/user.model'
import {MatButton} from '@angular/material/button'

@Component({
    selector: 'lwm-application-list',
    templateUrl: './application-list.component.html',
    styleUrls: ['./application-list.component.scss'],
    imports: [MatButton]
})
export class ApplicationListComponent {
    private readonly labworkApplicationService = inject(LabworkApplicationService)
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    readonly labworks = input.required<LabworkAtom[]>()
    readonly apps = input.required<LabworkApplicationAtom[]>()
    readonly applicant = input.required<StudentAtom>()

    private readonly applications = linkedSignal(() => this.apps())
    readonly hasSubscribableLabworks = computed(() => this.labworks().some(l => l.subscribable))
    readonly cards = computed(() => {
        const applications = firstByKey(this.applications(), app => app.labwork.id)
        return this.labworks()
            .filter(l => !l.published && (l.subscribable || applications.has(l.id)))
            .map(labwork => {
                const app = applications.get(labwork.id)
                const timestamp = app ? format(app.lastModified, 'dd.MM.yyyy - HH:mm') : ''
                return {labwork, app, timestamp}
            })
    })

    openApplication(labwork: LabworkAtom, app?: LabworkApplicationAtom) {
        const applicant = app?.applicant ?? this.applicant()
        const dialog = ApplicationDialogComponent.open(this.dialog, {mode: 'self', labwork, applicantId: applicant.id, existing: app})
        const save = openDialog(dialog, protocol => app
            ? this.labworkApplicationService.updateForSelf(protocol, app.id)
            : this.labworkApplicationService.createForSelf(protocol))

        subscribe(save.pipe(takeUntilDestroyed(this.destroyRef)), saved => {
            this.applications.update(rows => app
                ? rows.map(row => row.id === saved.id ? saved : row)
                : [...rows, saved])
        })
    }

    revokeApplication(app: LabworkApplicationAtom, label: string, timestamp: string) {
        const data = {label: `Praktikumsanmeldung für ${label} vom ${timestamp}`, id: app.id}
        subscribeDeleteDialog(
            DeleteDialogComponent.instance(this.dialog, data),
            this.labworkApplicationService.deleteForSelf,
            deleted => this.applications.update(rows => rows.filter(row => row.id !== deleted.id)),
            voidF,
            this.destroyRef
        )
    }
}
