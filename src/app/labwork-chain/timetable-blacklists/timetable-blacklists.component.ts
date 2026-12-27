import {compareByEnd} from '../../models/time.model'
import {Component, computed, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../models/labwork.model'
import {TimetableAtom} from '../../models/timetable'
import {
    MatTable,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow
} from '@angular/material/table'
import {Blacklist} from '../../models/blacklist.model'
import {LWMActionType} from '../../table-action-button/lwm-actions'
import {
    blacklistForm,
    formatBlacklistTableEntry,
    fullBlacklistLabel,
    localBlacklistsColumns
} from '../../blacklist/blacklist-view-model'
import {TableActionButtonComponent} from '../../table-action-button/table-action-button.component'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'
import {Observable} from 'rxjs'
import {MatDialog} from '@angular/material/dialog'
import {DeleteDialogComponent} from '../../shared-dialogs/delete/delete-dialog.component'
import {TimetableService} from '../../services/timetable.service'
import {openDialog, openDialogFromPayload} from '../../shared-dialogs/dialog-open-combinator'

@Component({
    selector: 'lwm-timetable-blacklists',
    templateUrl: './timetable-blacklists.component.html',
    imports: [
        AbstractHeaderComponent,
        MatTable,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatCellDef,
        MatCell,
        TableActionButtonComponent,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow
    ]
})
export class TimetableBlacklistsComponent {
    private readonly dialog = inject(MatDialog)
    private readonly timetableService = inject(TimetableService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly canEdit = input.required<boolean>()
    readonly timetableChange = output<() => Observable<TimetableAtom>>()

    readonly headerTitle = computed(
        () => `${this.canEdit() ? 'Bearbeitung geblockter' : 'Geblockte'} Tage für ${this.labwork().label}`
    )
    readonly headerActions = computed<LWMActionType[]>(() => (this.canEdit() ? ['create'] : []))
    readonly actions = computed<LWMActionType[]>(() => (this.canEdit() ? ['edit', 'delete'] : []))
    readonly columns = localBlacklistsColumns
    readonly displayedColumns = [...this.columns.map(c => c.attr), 'action']
    readonly rows = computed(() => [...this.timetable().localBlacklist].sort(compareByEnd))
    readonly prepareTableContent = formatBlacklistTableEntry

    onCreate() {
        this.timetableChange.emit(() => {
            const {id, labwork} = this.timetable()
            const form = blacklistForm(
                false,
                undefined,
                `${this.labwork().label}, ${this.labwork().semester.abbreviation}`
            )
            return openDialogFromPayload(this.dialog, form, body =>
                this.timetableService.addBlacklist(labwork.course, id, body)
            )
        })
    }

    onEdit(blacklist: Blacklist) {
        this.timetableChange.emit(() => {
            const {id, labwork} = this.timetable()
            return openDialogFromPayload(this.dialog, blacklistForm(false, blacklist), body =>
                this.timetableService.updateBlacklist(labwork.course, id, blacklist.id, body)
            )
        })
    }

    onDelete = (blacklist: Blacklist) => {
        this.timetableChange.emit(() => {
            const {id, labwork} = this.timetable()
            const deleteRef = DeleteDialogComponent.instance(this.dialog, {
                label: fullBlacklistLabel(blacklist),
                id: blacklist.id
            })
            return openDialog(deleteRef, blacklistId =>
                this.timetableService.removeBlacklist(labwork.course, id, blacklistId)
            )
        })
    }
}
