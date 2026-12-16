import {AfterViewInit, Component, DestroyRef, inject, input, viewChild, output} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../../../models/labwork.model'
import {MatDialog} from '@angular/material/dialog'
import {TimetableService} from '../../../services/timetable.service'
import {EMPTY, Observable} from 'rxjs'
import {TimetableAtom} from '../../../models/timetable'
import {TimetableEntryComponent} from '../entry/timetable-entry.component'
import {AuthorityService} from '../../../services/authority.service'
import {filter, map, switchMap} from 'rxjs/operators'
import {RoomService} from '../../../services/room.service'
import {
    createTimetableEntry$,
    removeTimetableEntry$,
    updateStartDate,
    updateSupervisorAndRoom,
    updateTime,
    updateTimetable$,
    updateTimetableEntry$
} from '../timetable-view-model'
import {User} from '../../../models/user.model'
import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {openDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {AbstractTimetableViewComponent} from '../../abstract-timetable-view/abstract-timetable-view.component'

@Component({
    selector: 'lwm-timetable-edit',
    templateUrl: './timetable-edit.component.html',
    styleUrls: ['./timetable-edit.component.scss'],
    imports: [AbstractTimetableViewComponent]
})
export class TimetableEditComponent implements AfterViewInit {
    private readonly dialog = inject(MatDialog)
    private readonly timetableService = inject(TimetableService)
    private readonly authorityService = inject(AuthorityService)
    private readonly roomService = inject(RoomService)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
    readonly canEdit = input.required<Readonly<boolean>>()

    readonly timetableUpdate = output<TimetableAtom>()

    readonly timetableComponent = viewChild.required(AbstractTimetableViewComponent)

    ngAfterViewInit() {
        this.applyChanges(
            this.timetableComponent().startDate.valueChanges.pipe(
                filter((date): date is Date => date !== null && this.canEdit()),
                switchMap(date => updateTimetable$(this.timetableService, this.timetable(), updateStartDate(date)))
            )
        )
    }

    private applyChanges(changes: Observable<TimetableAtom>) {
        changes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(timetable => {
            this.timetableUpdate.emit(timetable)
        })
    }

    onDateSelection(start: Date, end: Date) {
        const dialog = this.timetableEntryDialog(DialogMode.create, [])
        this.applyChanges(
            openDialog(dialog, result => {
                if (result.kind !== 'update') return EMPTY
                return createTimetableEntry$(
                    this.timetableService,
                    this.timetable(),
                    result.supervisors,
                    result.room,
                    start,
                    end
                )
            })
        )
    }

    onEventClick(index: number) {
        const {supervisor, room} = this.timetable().entries[index]
        const dialog = this.timetableEntryDialog(DialogMode.edit, supervisor, room)
        this.applyChanges(
            openDialog(dialog, result => {
                const timetable = this.timetable()
                switch (result.kind) {
                    case 'delete':
                        return removeTimetableEntry$(this.timetableService, timetable, index)
                    case 'update':
                        return updateTimetableEntry$(
                            this.timetableService,
                            timetable,
                            index,
                            updateSupervisorAndRoom(result.room, result.supervisors)
                        )
                    case 'cancel':
                        return EMPTY
                }
            })
        )
    }

    onTimeChange(index: number, start: Date, end: Date) {
        this.applyChanges(updateTimetableEntry$(this.timetableService, this.timetable(), index, updateTime(start, end)))
    }

    private timetableEntryDialog = (mode: DialogMode, supervisors: User[], room?: {id: string}) => {
        return TimetableEntryComponent.instance(
            this.dialog,
            mode,
            this.roomService.getAll(),
            supervisors,
            this.authorityService
                .getAuthoritiesForCourse(this.labwork().course.id)
                .pipe(map(xs => xs.map(x => x.user))),
            room
        )
    }
}
