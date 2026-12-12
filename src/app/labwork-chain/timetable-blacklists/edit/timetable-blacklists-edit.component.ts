import {Component, inject, input, linkedSignal, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {Observable} from 'rxjs'
import {MatDialog} from '@angular/material/dialog'
import {Blacklist} from '../../../models/blacklist.model'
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
import {openDialog, openDialogFromPayload} from '../../../shared-dialogs/dialog-open-combinator'
import {LWMActionType} from '../../../table-action-button/lwm-actions'
import {blacklistForm} from '../../../blacklist/blacklist-view-model'
import {AbstractBlacklistTimetableViewComponent} from '../../abstract-blacklist-timetable-view/abstract-blacklist-timetable-view.component'

@Component({
    selector: 'lwm-timetable-blacklists-edit',
    templateUrl: './timetable-blacklists-edit.component.html',
    styleUrls: ['./timetable-blacklists-edit.component.scss'],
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

    onCreate() {
        const {label, semester} = this.labwork()
        this.updateDataSource$(openDialogFromPayload(
            this.dialog, blacklistForm(false, undefined, `${label}, ${semester.abbreviation}`),
            addBlacklistToTimetable$(this.timetableService, this.blacklistService, this.currentTimetable())
        ))
    }

    onEdit(blacklist: Blacklist) {
        this.updateDataSource$(openDialogFromPayload(
            this.dialog, blacklistForm(false, blacklist),
            updateBlacklistInTimetable$(this.blacklistService, this.currentTimetable(), blacklist.id)
        ))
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
