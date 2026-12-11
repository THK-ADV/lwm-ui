import {Component, input, ChangeDetectionStrategy} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {TimetableAtom} from '../../../models/timetable'
import {AbstractTimetableViewComponent} from '../../abstract-timetable-view/abstract-timetable-view.component'

@Component({
    selector: 'lwm-timetable-view',
    templateUrl: './timetable-view.component.html',
    styleUrls: ['./timetable-view.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractTimetableViewComponent]
})
export class TimetableViewComponent {
    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly timetable = input.required<Readonly<TimetableAtom>>()
}
