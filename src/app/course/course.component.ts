import {Component, inject, ChangeDetectionStrategy} from '@angular/core'
import {Creatable, TableHeaderColumn, AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
import {Observable} from 'rxjs'
import {CourseAtom} from '../models/course.model'
import {CourseProtocol, CourseService} from '../services/course.service'
import {emptyCourseProtocol, partialCourseFormInputData} from '../utils/component.utils'
import {UserService} from '../services/user.service'
import {propertyOf} from '../utils/functions'

@Component({
    selector: 'lwm-course',
    templateUrl: './course.component.html',
    styleUrls: ['./course.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractCrudComponent]
})
export class CourseComponent {
    private readonly courseService = inject(CourseService)
    private readonly userService = inject(UserService)

    columns: TableHeaderColumn[]
    tableContent: (model: Readonly<CourseAtom>, attr: string) => string
    courses$: Observable<CourseAtom[]>
    creatable: Creatable<CourseProtocol, CourseAtom>

    constructor() {
        this.columns = [
            {attr: 'label', title: 'Bezeichnung'},
            {attr: 'description', title: 'Beschreibung'},
            {attr: 'abbreviation', title: 'Abkürzung'},
            {attr: 'lecturer', title: 'Dozent'},
            {attr: 'semesterIndex', title: 'Fachsemester'}
        ]

        this.tableContent = (c, attr) => {
            switch (attr) {
                case 'lecturer':
                    return `${c.lecturer.lastname}, ${c.lecturer.firstname}`
                default:
                    return propertyOf(c, attr)
            }
        }

        this.courses$ = this.courseService.getAll()
        this.creatable = {
            dialogTitle: 'Modul',
            emptyProtocol: emptyCourseProtocol,
            makeInput: partialCourseFormInputData(this.userService),
            commitProtocol: (p, s) => ({
                ...p,
                label: s?.label ?? p.label,
                lecturer: s?.lecturer?.id ?? p.lecturer
            }),
            create: this.courseService.create,
            update: this.courseService.update
        }
    }
}
