import {Component, DestroyRef, inject} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {EMPTY, Observable} from 'rxjs'
import {Blacklist} from '../models/blacklist.model'
import {BlacklistService} from '../services/blacklist.service'
import {
    blacklistForm,
    blacklistRangeForm,
    formatBlacklistTableEntry,
    globalBlacklistColumns
} from './blacklist-view-model'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {MatDialog} from '@angular/material/dialog'
import {Decision, DecisionDialogComponent} from '../shared-dialogs/decision-dialog/decision-dialog.component'
import {openDialog, openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {editableRows} from '../abstract-table/editable-rows'
import {AlertService} from '../services/alert.service'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {format} from '../utils/lwmdate-adapter'
import {ConfirmDialogComponent} from '../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {map, switchMap} from 'rxjs/operators'
import {PartialResult} from '../services/http.service'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {AbstractTableComponent} from '../abstract-table/abstract-table.component'

@Component({
    selector: 'lwm-blacklist',
    templateUrl: './blacklist.component.html',
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class BlacklistComponent {
    private readonly service = inject(BlacklistService)
    private readonly dialog = inject(MatDialog)
    private readonly alert = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    readonly columns = globalBlacklistColumns
    readonly tableContent = formatBlacklistTableEntry
    readonly rows = editableRows(() => this.service.getAllWithFilter({global: true}))

    readonly actions: LWMActionType[] = ['download', 'create']

    download = () => {
        const year = new Date().getFullYear()
        const $ = this.service.preview(year).pipe(
            // Do not ask on another page. A confirmed import still finishes.
            takeUntilDestroyed(this.destroyRef),
            switchMap(xs => {
                const dialogRef = ConfirmDialogComponent.instance(this.dialog, {
                    title: `Globale Feiertage für ${year} übernehmen?`,
                    body: xs.map(x => `${format(x.date, 'dd.MM.yyyy')} - ${x.label}`)
                })

                return openDialog(dialogRef, () => this.service.download(year))
            })
        )

        const updateUI = (r: PartialResult<Blacklist>) => {
            if (r.failed.length) {
                this.alert.reportAlert({type: 'danger', lines: r.failed})
            }

            if (r.created.length) {
                this.rows.addMany(r.created)
            }
        }

        $.subscribe(updateUI)
    }

    onCreate = () => {
        const decide = (d: Decision): Observable<Blacklist[]> => {
            // Do not ask on another page.
            if (this.destroyRef.destroyed) return EMPTY
            return d === 'first'
                ? openDialogFromPayload(this.dialog, blacklistForm(true), this.service.create).pipe(map(b => [b]))
                : openDialogFromPayload(this.dialog, blacklistRangeForm(), this.service.createFromRange)
        }

        const dialogRef = DecisionDialogComponent.instance(
            this.dialog,
            'Einzelnen Tag hinzufügen',
            'Zeitraum erstellen'
        )

        openDialog(dialogRef, decide).subscribe(this.rows.addMany)
    }

    onDelete = (blacklist: Blacklist) => {
        const dialogRef = DeleteDialogComponent.instance(this.dialog, {
            label: `${blacklist.label}: ${format(blacklist.date, 'dd.MM.yyyy')}`,
            id: blacklist.id
        })

        openDialog(dialogRef, this.service.delete).subscribe(this.rows.remove)
    }

    onEdit(blacklist: Blacklist) {
        openDialogFromPayload(this.dialog, blacklistForm(true, blacklist), body =>
            this.service.update(body, blacklist.id)
        ).subscribe(this.rows.update)
    }
}
