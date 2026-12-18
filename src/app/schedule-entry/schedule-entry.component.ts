import {UserContext} from '../security/user-context'
import {Component, inject} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {MatBadge} from '@angular/material/badge'
import {MatIcon} from '@angular/material/icon'
import {MatTableModule} from '@angular/material/table'
import {MatTooltip} from '@angular/material/tooltip'
import {ActivatedRoute, Router, RouterLink} from '@angular/router'
import {catchError, forkJoin, map, of, startWith, switchMap} from 'rxjs'
import {EntryTypeBonusFieldComponent} from '../report-card-table/entry-type-bonus-field/entry-type-bonus-field.component'
import {TernaryEntryTypeToggleComponent} from '../report-card-table/ternary-entry-type-toggle/ternary-entry-type-toggle.component'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ScheduleEntryService} from '../services/schedule-entry.service'
import {scheduleView} from './schedule-entry-view-model'

@Component({
    selector: 'lwm-schedule-entry',
    templateUrl: './schedule-entry.component.html',
    styleUrls: ['./schedule-entry.component.scss'],
    imports: [
        MatTableModule,
        MatIcon,
        MatTooltip,
        MatBadge,
        RouterLink,
        TernaryEntryTypeToggleComponent,
        EntryTypeBonusFieldComponent
    ]
})
export class ScheduleEntryComponent {
    readonly currentUser = inject(UserContext).currentUser
    private readonly router = inject(Router)
    private readonly schedule = inject(ScheduleEntryService)
    private readonly reportCards = inject(ReportCardEntryService)
    private mousePosition?: {screenX: number; screenY: number}

    readonly view = toSignal(
        inject(ActivatedRoute).paramMap.pipe(
            switchMap(params => {
                const course = params.get('cid')
                const entry = params.get('sid')
                if (!course || !entry) return of(null)
                return forkJoin({
                    schedule: this.schedule.get(course, entry),
                    participants: this.reportCards.fromScheduleEntry(course, entry)
                }).pipe(
                    map(({schedule, participants}) => scheduleView(schedule, participants)),
                    startWith(undefined),
                    catchError(() => of(null))
                )
            })
        )
    )

    onMouseDown({screenX, screenY}: MouseEvent) {
        this.mousePosition = {screenX, screenY}
    }

    // Dragging to select text should not navigate.
    onClick(event: MouseEvent, studentId: string) {
        if (this.mousePosition?.screenX === event.screenX && this.mousePosition.screenY === event.screenY) {
            void this.router.navigate(['students', studentId])
        }
    }
}
