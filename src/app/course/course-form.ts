import {dialogForm, autocomplete, numberField, textArea, textField} from '../shared-dialogs/forms/form.input'
import {forkJoin, map} from 'rxjs'
import {CrudForm} from '../abstract-crud/crud-form'
import {CourseAtom} from '../models/course.model'
import {User} from '../models/user.model'
import {CourseProtocol, CourseService} from '../services/course.service'
import {UserService} from '../services/user.service'
import {fullUserName} from '../utils/component.utils'

export function courseForm(courses: CourseService, users: UserService): CrudForm<CourseProtocol, CourseAtom> {
    const teachingStaff = () => forkJoin([
        users.getAllWithFilter({attribute: 'status', value: 'employee'}),
        users.getAllWithFilter({attribute: 'status', value: 'lecturer'})
    ]).pipe(map(groups => groups.flat()))

    return {
        dialog: (mode, course) => dialogForm(mode, 'Modul', {
            label: textField('Bezeichnung', course?.label, !!course),
            description: textArea('Beschreibung', course?.description),
            abbreviation: textField('Abkürzung', course?.abbreviation),
            lecturer: autocomplete<User>('Dozent', fullUserName, teachingStaff, course?.lecturer),
            semesterIndex: numberField('Fachsemester', course?.semesterIndex)
        }, ({lecturer, ...values}) => ({
            ...values, lecturer: lecturer.id
        })),
        create: courses.create,
        update: courses.update
    }
}
