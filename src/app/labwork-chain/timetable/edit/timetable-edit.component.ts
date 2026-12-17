import {AfterViewInit, Component, DestroyRef, inject, input, viewChild, output} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../../../models/labwork.model'
import {MatDialog} from '@angular/material/dialog'
import {TimetableService} from '../../../services/timetable.service'
import {EMPTY, Observable} from 'rxjs'
import {TimetableAtom} from '../../../models/timetable'
import {TimetableEntryComponent} from '../entry/timetable-entry.component'
import {AuthorityService} from '../../../services/authority.service'
import {map} from 'rxjs/operators'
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

    readonly timetableChange = output<() => Observable<TimetableAtom>>()

    readonly timetableComponent = viewChild.required(AbstractTimetableViewComponent)

    ngAfterViewInit() {
        this.timetableComponent()
            .startDate.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(date => {
                if (date && this.canEdit()) {
                    this.timetableChange.emit(() =>
                        updateTimetable$(this.timetableService, this.timetable(), updateStartDate(date))
                    )
                }
            })
    }

    onDateSelection(start: Date, end: Date) {
        this.timetableChange.emit(() => {
            const timetable = this.timetable()
            const dialog = this.timetableEntryDialog(DialogMode.create, [])
            return openDialog(dialog, result => {
                if (result.kind !== 'update') return EMPTY
                return createTimetableEntry$(
                    this.timetableService,
                    timetable,
                    result.supervisors,
                    result.room,
                    start,
                    end
                )
            })
        })
    }

    onEventClick(index: number) {
        this.timetableChange.emit(() => {
            const timetable = this.timetable()
            const {supervisor, room} = timetable.entries[index]
            const dialog = this.timetableEntryDialog(DialogMode.edit, supervisor, room)
            return openDialog(dialog, result => {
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
        })
    }

    onTimeChange(index: number, start: Date, end: Date) {
        this.timetableChange.emit(() =>
            updateTimetableEntry$(this.timetableService, this.timetable(), index, updateTime(start, end))
        )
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
