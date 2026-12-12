import {Component, computed, DestroyRef, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../models/labwork.model'
import {TimetableAtom} from '../../models/timetable'
import {MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {Blacklist} from '../../models/blacklist.model'
import {deleteAction, editAction} from '../../table-action-button/lwm-actions'
import {dateOrderingASC} from '../../utils/functions'
import {blacklistForm, formatBlacklistTableEntry, localBlacklistsColumns} from '../../blacklist/blacklist-view-model'
import {TableActionButtonComponent} from '../../table-action-button/table-action-button.component'
import {ActionType, AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'
import {Observable} from 'rxjs'
import {MatDialog} from '@angular/material/dialog'
import {BlacklistService} from '../../services/blacklist.service'
import {DeleteDialogComponent} from '../../shared-dialogs/delete/delete-dialog.component'
import {
    addBlacklistToTimetable$,
    fullBlacklistLabel,
    removeBlacklistFromTimetable$,
    updateBlacklistInTimetable$
} from './timetable-blacklists-view-model'
import {TimetableService} from '../../services/timetable.service'
import {openDialog, openDialogFromPayload} from '../../shared-dialogs/dialog-open-combinator'

@Component({
    selector: 'lwm-timetable-blacklists',
    templateUrl: './timetable-blacklists.component.html',
    imports: [AbstractHeaderComponent, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, TableActionButtonComponent, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow]
})
export class TimetableBlacklistsComponent {
    private readonly dialog = inject(MatDialog)
    private readonly blacklistService = inject(BlacklistService)
    private readonly timetableService = inject(TimetableService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly canEdit = input.required<boolean>()
    readonly timetableUpdate = output<TimetableAtom>()

    readonly headerTitle = computed(() =>
        `${this.canEdit() ? 'Bearbeitung geblockter' : 'Geblockte'} Tage für ${this.labwork().label}`
    )
    readonly headerActions = computed<ActionType[]>(() => this.canEdit() ? [{type: 'create', label: undefined}] : [])
    readonly actions = computed(() => this.canEdit() ? [editAction(), deleteAction()] : [])
    readonly columns = localBlacklistsColumns()
    readonly displayedColumns = [...this.columns.map(c => c.attr), 'action']
    readonly rows = computed(() => [...this.timetable().localBlacklist].sort((a, b) => dateOrderingASC(a.date, b.date)))
    readonly prepareTableContent = formatBlacklistTableEntry

    private readonly destroyRef = inject(DestroyRef)

    private applyChanges(changes: Observable<TimetableAtom>) {
        // Finish both writes even if the user leaves while creating a blacklist.
        changes.subscribe(timetable => {
            if (!this.destroyRef.destroyed) this.timetableUpdate.emit(timetable)
        })
    }

    onCreate() {
        const {label, semester} = this.labwork()
        this.applyChanges(openDialogFromPayload(
            this.dialog, blacklistForm(false, undefined, `${label}, ${semester.abbreviation}`),
            addBlacklistToTimetable$(this.timetableService, this.blacklistService, this.timetable())
        ))
    }

    onEdit(blacklist: Blacklist) {
        this.applyChanges(openDialogFromPayload(
            this.dialog, blacklistForm(false, blacklist),
            updateBlacklistInTimetable$(this.blacklistService, this.timetable(), blacklist.id)
        ))
    }

    onDelete = (blacklist: Blacklist) => {
        const deleteRef = DeleteDialogComponent.instance(
            this.dialog,
            {label: fullBlacklistLabel(blacklist), id: blacklist.id}
        )

        this.applyChanges(
            openDialog(
                deleteRef,
                removeBlacklistFromTimetable$(this.timetableService, this.timetable())
            )
        )
    }
}
