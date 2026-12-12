import {Component, DestroyRef, inject} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {identity, Observable} from 'rxjs'
import {Blacklist, BlacklistProtocol} from '../models/blacklist.model'
import {BlacklistRangeProtocol, BlacklistService} from '../services/blacklist.service'
import {
    createGlobalBlacklistFromOutputData,
    createGlobalBlacklistRangeFromOutputData,
    emptyGlobalBlacklistProtocol,
    formatBlacklistTableEntry,
    globalBlacklistColumns,
    globalBlacklistInputData,
    globalBlacklistRangeInputData
} from './blacklist-view-model'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {MatDialog} from '@angular/material/dialog'
import {Decision, DecisionDialogComponent} from '../shared-dialogs/decision-dialog/decision-dialog.component'
import {openConfirmationDialog, openDialog, openDialogFromPayload, subscribeDeleteDialog} from '../shared-dialogs/dialog-open-combinator'
import {FormPayload} from '../shared-dialogs/create-update/create-update-dialog.component'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../shared-dialogs/dialog.mode'
import {nonEmpty, subscribe} from '../utils/functions'
import {editableRows} from '../abstract-table/editable-rows'
import {AlertService} from '../services/alert.service'
import {DeleteDialogComponent} from '../shared-dialogs/delete/delete-dialog.component'
import {format} from '../utils/lwmdate-adapter'
import {isUniqueEntity} from '../models/unique.entity.model'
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
            const mode = DialogMode.create

            switch (d.kind) {
                case 'first':
                    return this.openUpdateDialog(emptyGlobalBlacklistProtocol(), this.service.create).pipe(map(b => [b]))
                case 'second':
                    const payload: FormPayload<BlacklistRangeProtocol> = {
                        headerTitle: dialogTitle(mode, 'Globale Blacklists'),
                        submitTitle: dialogSubmitTitle(mode),
                        data: globalBlacklistRangeInputData(),
                        makeProtocol: createGlobalBlacklistRangeFromOutputData
                    }

                    return openDialogFromPayload(this.dialog, payload, this.service.createFromRange)
            }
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

    onEdit = (blacklist: Blacklist) => {
        const $ = this.openUpdateDialog(
            blacklist,
            b => this.service.update(b, blacklist.id)
        )

        subscribe($.pipe(takeUntilDestroyed(this.destroyRef)), this.rows.update)
    }

    private openUpdateDialog = (
        blacklist: BlacklistProtocol | Blacklist,
        andThen: (b: BlacklistProtocol) => Observable<Blacklist>
    ) => {
        const isModel = isUniqueEntity(blacklist)
        const mode = isModel ? DialogMode.edit : DialogMode.create
        const payload: FormPayload<BlacklistProtocol> = {
            headerTitle: dialogTitle(mode, 'Globale Blacklist'),
            submitTitle: dialogSubmitTitle(mode),
            data: globalBlacklistInputData(blacklist, isModel),
            makeProtocol: createGlobalBlacklistFromOutputData(isUniqueEntity(blacklist) ? blacklist : undefined)
        }

        return openDialogFromPayload(this.dialog, payload, andThen)
    }
}
