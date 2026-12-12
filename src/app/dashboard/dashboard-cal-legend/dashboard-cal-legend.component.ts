import {Component, input, output} from '@angular/core'
import {colorForCourse} from '../../utils/course-colors'
import {CourseAtom} from '../../models/course.model'

@Component({
    selector: 'lwm-dashboard-cal-legend',
    templateUrl: './dashboard-cal-legend.component.html',
    styleUrls: ['./dashboard-cal-legend.component.scss']
})
export class DashboardCalLegendComponent {

    readonly title = input.required<string>()
    readonly courses = input.required<CourseAtom[]>()
    readonly legendClicked = output<CourseAtom>()
    readonly colorForCourse = colorForCourse
}
