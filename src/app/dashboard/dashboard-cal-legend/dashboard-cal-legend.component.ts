import {Component, inject, input} from '@angular/core'
import {ActivatedRoute, RouterLink} from '@angular/router'
import {colorForCourse} from '../../utils/course-colors'
import {CourseRef} from '../../models/course.model'

/** Explains the colors of the calendar and leads to the courses. */
@Component({
    selector: 'lwm-dashboard-cal-legend',
    templateUrl: './dashboard-cal-legend.component.html',
    styleUrls: ['./dashboard-cal-legend.component.scss'],
    imports: [RouterLink]
})
export class DashboardCalLegendComponent {
    protected readonly route = inject(ActivatedRoute)
    protected readonly colorForCourse = colorForCourse

    readonly courses = input.required<CourseRef[]>()
}
