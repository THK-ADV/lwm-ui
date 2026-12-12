import {forkJoin, map} from 'rxjs'
import {CrudForm} from '../abstract-crud/crud-form'
import {CourseAtom} from '../models/course.model'
import {createProtocol} from '../models/protocol.model'
import {User} from '../models/user.model'
import {CourseProtocol, CourseService} from '../services/course.service'
import {UserService} from '../services/user.service'
import {FormInputNumber} from '../shared-dialogs/forms/form.input.number'
import {FormInputOption} from '../shared-dialogs/forms/form.input.option'
import {FormInputString, FormInputTextArea} from '../shared-dialogs/forms/form.input.string'
import {fullUserName} from '../utils/component.utils'
import {invalidChoiceKey} from '../utils/form.validator'

export function courseForm(courses: CourseService, users: UserService): CrudForm<CourseProtocol, CourseAtom> {
    const teachingStaff = () => forkJoin([
        users.getAllWithFilter({attribute: 'status', value: 'employee'}),
        users.getAllWithFilter({attribute: 'status', value: 'lecturer'})
    ]).pipe(map(groups => groups.flat()))

    return {
        title: 'Modul',
        fields: [
            {attr: 'label', title: 'Bezeichnung', fixedOnEdit: true, input: c => new FormInputString(c?.label ?? '')},
            {attr: 'description', title: 'Beschreibung', input: c => new FormInputTextArea(c?.description ?? '')},
            {attr: 'abbreviation', title: 'Abkürzung', input: c => new FormInputString(c?.abbreviation ?? '')},
            {
                attr: 'lecturer', title: 'Dozent', fixedOnEdit: true,
                input: c => c
                    ? new FormInputString(fullUserName(c.lecturer))
                    : new FormInputOption<User>('lecturer', invalidChoiceKey, true, fullUserName, teachingStaff())
            },
            {attr: 'semesterIndex', title: 'Fachsemester', input: c => new FormInputNumber(c?.semesterIndex ?? 0)}
        ],
        makeProtocol: (output, course) => createProtocol(output, {
            label: course?.label ?? '', description: '', abbreviation: '', lecturer: course?.lecturer.id ?? '', semesterIndex: 0
        }),
        create: courses.create,
        update: courses.update
    }
}
