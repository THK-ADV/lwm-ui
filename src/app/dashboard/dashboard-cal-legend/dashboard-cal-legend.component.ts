import {Component, computed, input, output, ChangeDetectionStrategy} from '@angular/core'
import {colorForCourse} from '../../utils/course-colors'
import {CourseAtom} from '../../models/course.model'

interface LegendViewItem {
    label: string
    color: string
    course: CourseAtom
}

@Component({
    selector: 'lwm-dashboard-cal-legend',
    templateUrl: './dashboard-cal-legend.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./dashboard-cal-legend.component.scss']
})
export class DashboardCalLegendComponent {

    readonly title = input<string>()
    readonly courses = input.required<CourseAtom[]>()

    readonly legendViewItems = computed<LegendViewItem[]>(() =>
        this.courses().map(c => ({
            label: c.abbreviation,
            color: colorForCourse(c.id),
            course: c
        }))
    )

    readonly legendClicked = output<CourseAtom>()

    onClick = (l: LegendViewItem) =>
        this.legendClicked.emit(l.course)
}
