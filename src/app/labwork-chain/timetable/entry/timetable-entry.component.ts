import {Component, inject, signal} from '@angular/core'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions
} from '@angular/material/dialog'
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
import {combineLatest, map, Observable} from 'rxjs'
import {toObservable} from '@angular/core/rxjs-interop'
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms'
import {User} from '../../../models/user.model'
import {FormInputOption} from '../../../shared-dialogs/forms/form.input.option'
import {invalidChoiceKey} from '../../../utils/form.validator'
import {formatUser} from '../../../utils/component.utils'
import {Room} from '../../../models/room.model'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../../../shared-dialogs/dialog.mode'
import {isRoom, isUser} from '../../../utils/type.check.utils'
import {actions} from '../../../table-action-button/lwm-actions'
import {resetControl} from '../../../utils/form-control-utils'
import {AsyncPipe} from '@angular/common'
import {TableActionButtonComponent} from '../../../table-action-button/table-action-button.component'
import {MatIcon} from '@angular/material/icon'
import {MatButton, MatIconButton} from '@angular/material/button'
import {MatOption} from '@angular/material/core'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatSuffix, MatError} from '@angular/material/form-field'

export interface Delete {
    readonly kind: 'delete'
}

export interface Cancel {
    readonly kind: 'cancel'
}

export interface Update {
    readonly kind: 'update'
    readonly supervisors: User[]
    readonly room: Room
}

export type TimetableEntryDialogResult = Delete | Cancel | Update

interface TimetableEntryDialogData {
    currentRoom?: {id: string}
    allRooms$: Readonly<Observable<Room[]>>
    currentSupervisors: User[]
    allCourseMembers$: Readonly<Observable<User[]>>
    mode: DialogMode
}

@Component({
    selector: 'lwm-timetable-entry',
    templateUrl: './timetable-entry.component.html',
    styleUrls: ['./timetable-entry.component.scss'],
    imports: [
        MatDialogTitle,
        MatDialogContent,
        ReactiveFormsModule,
        MatFormField,
        MatLabel,
        MatInput,
        MatAutocompleteTrigger,
        MatAutocomplete,
        MatOption,
        MatButton,
        MatIconButton,
        MatSuffix,
        MatIcon,
        MatError,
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
        MatRow,
        MatDialogActions,
        AsyncPipe
    ]
})
export class TimetableEntryComponent {
    readonly actions = actions
    private readonly dialogRef = inject<MatDialogRef<TimetableEntryComponent, TimetableEntryDialogResult>>(MatDialogRef)
    private readonly payload = inject<TimetableEntryDialogData>(MAT_DIALOG_DATA)

    readonly headerTitle = dialogTitle(this.payload.mode, 'Eintrag')
    readonly submitTitle = dialogSubmitTitle(this.payload.mode)
    readonly canDelete = this.payload.mode === DialogMode.edit
    readonly displayedColumns = ['name', 'systemId', 'action']

    readonly supervisors = signal(this.payload.currentSupervisors)
    private readonly available$ = combineLatest([this.payload.allCourseMembers$, toObservable(this.supervisors)]).pipe(
        map(([members, assigned]) => members.filter(m => !assigned.some(a => a.id === m.id)))
    )

    readonly supervisor = new FormInputOption<User>('supervisor', invalidChoiceKey, false, formatUser, this.available$)
    readonly room = new FormInputOption<Room>(
        'room',
        invalidChoiceKey,
        true,
        r => r.label,
        this.payload.allRooms$,
        undefined,
        rooms => rooms.find(r => r.id === this.payload.currentRoom?.id)
    )
    readonly formGroup = new FormGroup({
        supervisor: new FormControl<User | string>('', this.supervisor.validator),
        room: new FormControl<Room | string>('', this.room.validator)
    })

    constructor() {
        this.supervisor.onInit(this.formGroup)
        this.room.onInit(this.formGroup)
    }

    static instance(
        dialog: MatDialog,
        mode: DialogMode,
        allRooms$: Readonly<Observable<Room[]>>,
        currentSupervisors: User[],
        allCourseMembers$: Readonly<Observable<User[]>>,
        currentRoom?: {id: string}
    ): MatDialogRef<TimetableEntryComponent, TimetableEntryDialogResult> {
        return dialog.open(TimetableEntryComponent, {
            data: {currentRoom, allRooms$, currentSupervisors, allCourseMembers$, mode}
        })
    }

    canAdd(value: unknown): value is User {
        return isUser(value) && !this.supervisors().some(user => user.id === value.id)
    }

    add() {
        const control = this.formGroup.controls.supervisor
        const user = control.value
        if (!this.canAdd(user)) return

        this.supervisors.update(users => [...users, user])
        resetControl(control)
    }

    remove(user: User) {
        this.supervisors.update(users => users.filter(u => u.id !== user.id))
        resetControl(this.formGroup.controls.supervisor)
    }

    submit() {
        const room = this.formGroup.controls.room.value
        if (this.formGroup.valid && isRoom(room)) {
            this.dialogRef.close({kind: 'update', room, supervisors: this.supervisors()})
        }
    }

    cancel = () => this.dialogRef.close({kind: 'cancel'})
    delete = () => this.dialogRef.close({kind: 'delete'})
}
