import {Component, inject} from '@angular/core'
import {AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
import {CourseAtom} from '../models/course.model'
import {CourseService} from '../services/course.service'
import {fullUserName} from '../utils/component.utils'
import {courseForm} from './course-form'
import {UserService} from '../services/user.service'
import {propertyOf} from '../utils/functions'
import {UserContext} from '../security/user-context'

@Component({
    selector: 'lwm-course',
    templateUrl: './course.component.html',
    styleUrls: ['./course.component.scss'],
    imports: [AbstractCrudComponent]
})
export class CourseComponent {
    private readonly courseService = inject(CourseService)

    readonly courses$ = this.courseService.getAll()
    readonly form = courseForm(this.courseService, inject(UserService), inject(UserContext))
    readonly tableContent = (course: CourseAtom, attr: string) =>
        attr === 'lecturer' ? fullUserName(course.lecturer) : propertyOf(course, attr)
}
