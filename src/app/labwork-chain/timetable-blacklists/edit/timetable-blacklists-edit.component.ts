import {Component, inject, input, linkedSignal, output, ChangeDetectionStrategy} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {Observable} from 'rxjs'
import {MatDialog} from '@angular/material/dialog'
import {Blacklist, BlacklistProtocol} from '../../../models/blacklist.model'
import {BlacklistService} from '../../../services/blacklist.service'
import {TimetableAtom} from '../../../models/timetable'
import {DeleteDialogComponent} from '../../../shared-dialogs/delete/delete-dialog.component'
import {
    addBlacklistToTimetable$,
    fullBlacklistLabel,
    removeBlacklistFromTimetable$,
    updateBlacklistInTimetable$
} from '../timetable-blacklists-view-model'
import {TimetableService} from '../../../services/timetable.service'
import {subscribe} from '../../../utils/functions'
import {FormPayload} from '../../../shared-dialogs/create-update/create-update-dialog.component'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../../../shared-dialogs/dialog.mode'
import {openDialog, openDialogFromPayload} from '../../../shared-dialogs/dialog-open-combinator'
import {LWMActionType} from '../../../table-action-button/lwm-actions'
import {
    createLocalBlacklistFromOutputData,
    localBlacklistCreationInputData,
    localBlacklistInputData,
    updateLocalBlacklistFromOutputData
} from '../../../blacklist/blacklist-view-model'
import {AbstractBlacklistTimetableViewComponent} from '../../abstract-blacklist-timetable-view/abstract-blacklist-timetable-view.component'

@Component({
    selector: 'lwm-timetable-blacklists-edit',
    templateUrl: './timetable-blacklists-edit.component.html',
    styleUrls: ['./timetable-blacklists-edit.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractBlacklistTimetableViewComponent]
})
export class TimetableBlacklistsEditComponent {
    private readonly dialog = inject(MatDialog)
    private readonly blacklistService = inject(BlacklistService)
    private readonly timetableService = inject(TimetableService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    // the timetable including the updates made in this view
    protected readonly currentTimetable = linkedSignal(() => this.timetable())

    readonly timetableUpdate = output<TimetableAtom>()

    private updateDataSource = (t: TimetableAtom) => {
        console.log('updating blacklist entries')

        this.currentTimetable.set(t)
        this.timetableUpdate.emit(t)
    }

    private updateDataSource$ = (ot: Observable<TimetableAtom>) => {
        // one-shot (possibly multi-step) mutation: must not be cancelled if the view is closed meanwhile
        subscribe(ot, this.updateDataSource)
    }

    canCreate = (): LWMActionType | undefined => {
        return this.hasPermission() ? 'create' : undefined
    }

    onCreate = () => {
        const mode = DialogMode.create
        const payload: FormPayload<BlacklistProtocol> = {
            headerTitle: dialogTitle(mode, 'Lokale Blacklist'),
            submitTitle: dialogSubmitTitle(mode),
            data: localBlacklistCreationInputData(`${this.labwork().label}, ${this.labwork().semester.abbreviation}`),
            makeProtocol: createLocalBlacklistFromOutputData  // TODO maybe we should merge withCreateProtocol with makeProtocol and give the user the chance to catch up with disabled updates. since they are always used together. don't they?
        }

        this.updateDataSource$(
            openDialogFromPayload(
                this.dialog,
                payload,
                addBlacklistToTimetable$(this.timetableService, this.blacklistService, this.currentTimetable()) // TODO this should be handled by the backend (see delete)
            )
        )
    }

    onEdit = (blacklist: Blacklist) => {
        const mode = DialogMode.edit
        const payload: FormPayload<BlacklistProtocol> = {
            headerTitle: dialogTitle(mode, 'Lokale Blacklist'),
            submitTitle: dialogSubmitTitle(mode),
            data: localBlacklistInputData(blacklist, true),
            makeProtocol: updateLocalBlacklistFromOutputData(blacklist) // TODO maybe we should merge withCreateProtocol with makeProtocol and give the user the chance to catch up with disabled updates. since they are always used together. don't they?
        }

        this.updateDataSource$(
            openDialogFromPayload(
                this.dialog,
                payload,
                updateBlacklistInTimetable$(this.blacklistService, this.currentTimetable(), blacklist.id)
            )
        )
    }

    onDelete = (blacklist: Blacklist) => {
        const deleteRef = DeleteDialogComponent.instance(
            this.dialog,
            {label: fullBlacklistLabel(blacklist), id: blacklist.id}
        )

        this.updateDataSource$(
            openDialog(
                deleteRef,
                removeBlacklistFromTimetable$(this.timetableService, this.currentTimetable())
            )
        )
    }
}
