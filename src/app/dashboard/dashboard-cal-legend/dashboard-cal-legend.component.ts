import {Component, input, output} from '@angular/core'
import {colorForCourse} from '../../utils/course-colors'
import {CourseRef} from '../../models/course.model'

@Component({
    selector: 'lwm-dashboard-cal-legend',
    templateUrl: './dashboard-cal-legend.component.html',
    styleUrls: ['./dashboard-cal-legend.component.scss']
})
export class DashboardCalLegendComponent {
    readonly title = input.required<string>()
    readonly courses = input.required<CourseRef[]>()
    readonly legendClicked = output<CourseRef>()
    readonly colorForCourse = colorForCourse
}
