import {Component, input, ChangeDetectionStrategy} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {TimetableAtom} from '../../../models/timetable'
import {AbstractBlacklistTimetableViewComponent} from '../../abstract-blacklist-timetable-view/abstract-blacklist-timetable-view.component'

@Component({
    selector: 'lwm-timetable-blacklist-view',
    templateUrl: './timetable-blacklist-view.component.html',
    styleUrls: ['./timetable-blacklist-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractBlacklistTimetableViewComponent]
})
export class TimetableBlacklistViewComponent {
    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
}
