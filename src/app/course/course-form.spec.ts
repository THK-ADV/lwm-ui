import {FormGroup} from '@angular/forms'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {CourseAtom} from '../models/course.model'
import {User} from '../models/user.model'
import {CourseService} from '../services/course.service'
import {UserService} from '../services/user.service'
import {DialogMode} from '../shared-dialogs/dialog.mode'
import {autocomplete} from '../shared-dialogs/forms/form.input'
import {courseForm} from './course-form'

const lecturer = {id: 'old', campusId: 'old', firstname: 'Ada', lastname: 'Alt', email: 'ada@example.org'}
const successor: User = {id: 'new', campusId: 'new', firstname: 'Bea', lastname: 'Neu'}
const course: CourseAtom = {
    id: 'course',
    label: 'Algorithmen',
    description: 'AD',
    abbreviation: 'AD',
    lecturer,
    semesterIndex: 3
}

it('keeps the label fixed but lets an update change the lecturer', () => {
    const getAllWithFilter = vi.fn(() => of([lecturer, successor]))
    const form = courseForm({} as CourseService, {getAllWithFilter} as unknown as UserService)
    const payload = form.dialog(DialogMode.edit, course)
    const controls = payload.formGroup.controls
    const field = payload.fields.find(f => f.attr === 'lecturer')!
    if (field.type !== 'options') throw new Error('lecturer must be an autocomplete')
    const option = field.option('lecturer')
    option.onInit(payload.formGroup)

    expect(controls['label'].disabled).toBe(true)
    expect(controls['lecturer'].enabled).toBe(true)
    expect(controls['lecturer'].value).toBe(lecturer)
    let shown: User[] = []
    vi.useFakeTimers()
    option.filteredOptions.subscribe(options => (shown = options))
    vi.advanceTimersByTime(200)
    vi.useRealTimers()
    expect(shown).toEqual([lecturer])
    controls['lecturer'].setValue('')
    expect(shown).toEqual([lecturer, successor])
    expect(getAllWithFilter).toHaveBeenCalledExactlyOnceWith({status: ['employee', 'lecturer']})

    controls['lecturer'].setValue(successor)
    expect(payload.formGroup.valid).toBe(true)
    expect(payload.makeProtocol()).toEqual({
        label: 'Algorithmen',
        description: 'AD',
        abbreviation: 'AD',
        lecturer: 'new',
        semesterIndex: 3
    })
})

it('still fixes other existing autocomplete values without loading options', () => {
    const load = vi.fn(() => of([successor]))
    const field = autocomplete<User>('Semester', u => u.lastname, load, successor)
    const option = field.option('semester')

    expect(field.control.disabled).toBe(true)
    option.onInit(new FormGroup({semester: field.control}))
    option.filteredOptions.subscribe(options => expect(options).toEqual([]))
    expect(load).not.toHaveBeenCalled()
})
