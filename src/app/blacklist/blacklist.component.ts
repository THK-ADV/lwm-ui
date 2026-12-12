import {Component, DestroyRef, inject} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {identity, Observable} from 'rxjs'
import {Blacklist} from '../models/blacklist.model'
import {BlacklistService} from '../services/blacklist.service'
import {blacklistForm, blacklistRangeForm, formatBlacklistTableEntry, globalBlacklistColumns} from './blacklist-view-model'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {MatDialog} from '@angular/material/dialog'
import {Decision, DecisionDialogComponent} from '../shared-dialogs/decision-dialog/decision-dialog.component'
import {openConfirmationDialog, openDialog, openDialogFromPayload, subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {nonEmpty, subscribe} from '../utils/functions'
import {editableRows} from '../abstract-table/editable-rows'
import {AlertService} from '../services/alert.service'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {format} from '../utils/lwmdate-adapter'
import {ConfirmDialogComponent} from '../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {map, switchMap} from 'rxjs/operators'
import {PartialResult} from '../services/http.service'
import {makeHtmlParagraphs} from '../html-builder/html-builder'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {AbstractTableComponent} from '../abstract-table/abstract-table.component'

@Component({
    selector: 'lwm-blacklist',
    templateUrl: './blacklist.component.html',
    styleUrls: ['./blacklist.component.scss'],
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class BlacklistComponent {
    private readonly service = inject(BlacklistService)
    private readonly dialog = inject(MatDialog)
    private readonly alert = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    readonly columns = globalBlacklistColumns()
    readonly tableContent = formatBlacklistTableEntry
    readonly rows = editableRows(() => this.service.getAllWithFilter({attribute: 'global', value: 'true'}))

    actions = (): ActionType[] => [
        {type: 'download', label: undefined},
        {type: 'create', label: undefined}
    ]

    onAction = (a: LWMActionType) => {
        switch (a) {
            case 'create':
                this.onCreate()
                break
            case 'download':
                this.download()
                break
            default:
                this.alert.reportError(new Error(`action ${a} is currently not supported`))
                break
        }
    }

    private download = () => {
        const year = new Date().getFullYear()
        const $ = this.service.preview(year).pipe(
            switchMap(xs => {
                    const dialogRef = ConfirmDialogComponent.instance(
                        this.dialog,
                        {
                            title: `Globale Feiertage für ${year} übernehmen?`,
                            body: makeHtmlParagraphs(xs, x => `${format(x.date, 'dd.MM.yyyy')} - ${x.label}`)
                        }
                    )

                    return openConfirmationDialog(dialogRef, () => this.service.download(year))
                }
            )
        )

        const updateUI = (r: PartialResult<Blacklist>) => {
            if (nonEmpty(r.failed)) {
                this.alert.reportAlert({type: 'danger', body: makeHtmlParagraphs(r.failed, identity)})
            }

            if (nonEmpty(r.created)) {
                this.rows.addMany(r.created)
            }
        }

        subscribe($.pipe(takeUntilDestroyed(this.destroyRef)), updateUI)
    }

    private onCreate = () => {
        const decide = (d: Decision): Observable<Blacklist[]> => {
            return d.kind === 'first'
                ? openDialogFromPayload(this.dialog, blacklistForm(true), this.service.create).pipe(map(b => [b]))
                : openDialogFromPayload(this.dialog, blacklistRangeForm(), this.service.createFromRange)
        }

        const dialogRef = DecisionDialogComponent.instance(
            this.dialog,
            'Einzelnen Tag hinzufügen',
            'Zeitraum erstellen'
        )

        subscribe(
            openDialog(dialogRef, decide).pipe(takeUntilDestroyed(this.destroyRef)),
            this.rows.addMany
        )
    }

    onDelete = (blacklist: Blacklist) => {
        const dialogRef = DeleteDialogComponent.instance(
            this.dialog,
            {label: `${blacklist.label}: ${format(blacklist.date, 'dd.MM.yyyy')}`, id: blacklist.id}
        )

        subscribeDeleteDialog(
            dialogRef,
            this.service.delete,
            this.rows.remove,
            this.alert.reportError,
            this.destroyRef
        )
    }

    onEdit(blacklist: Blacklist) {
        openDialogFromPayload(this.dialog, blacklistForm(true, blacklist), body => this.service.update(body, blacklist.id))
            .pipe(takeUntilDestroyed(this.destroyRef)).subscribe(this.rows.update)
    }
}
