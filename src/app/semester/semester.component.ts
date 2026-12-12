import {Component, inject} from '@angular/core'
import {Semester, SemesterProtocol} from '../models/semester.model'
import {CrudForm} from '../abstract-crud/crud-form'
import {createProtocol} from '../models/protocol.model'
import {SemesterService} from '../services/semester.service'
import {format} from '../utils/lwmdate-adapter'
import {AbstractCrudComponent, Deletable} from '../abstract-crud/abstract-crud.component'
import {FormInputString} from '../shared-dialogs/forms/form.input.string'
import {FormInputDate} from '../shared-dialogs/forms/form.input.date'
import {propertyOf} from '../utils/functions'

@Component({
    selector: 'lwm-semester',
    templateUrl: './semester.component.html',
    styleUrls: ['./semester.component.scss'],
    imports: [AbstractCrudComponent]
})
export class SemesterComponent {
    private readonly service = inject(SemesterService)

    readonly semesters$ = this.service.getAll()
    readonly tableContent = (semester: Semester, attr: string) => {
        const value = propertyOf(semester, attr)
        return value instanceof Date ? format(value, 'dd.MM.yyyy') : value
    }
    readonly form: CrudForm<SemesterProtocol, Semester> = {
        title: 'Semester',
        fields: [
            {attr: 'label', title: 'Bezeichnung', input: s => new FormInputString(s?.label ?? '')},
            {attr: 'abbreviation', title: 'Abkürzung', input: s => new FormInputString(s?.abbreviation ?? '')},
            {attr: 'start', title: 'Semesterstart', fixedOnEdit: true, input: s => new FormInputDate(s?.start ?? '')},
            {attr: 'end', title: 'Semesterende', fixedOnEdit: true, input: s => new FormInputDate(s?.end ?? '')},
            {attr: 'examStart', title: 'Beginn 1. Prüfungsphase', fixedOnEdit: true, input: s => new FormInputDate(s?.examStart ?? '')}
        ],
        validator: group => {
            const start = group.get('start')!
            const end = group.get('end')!
            if (!start.value || !end.value || start.value < end.value) return null

            const error = {start: 'Semesterstart muss vor dem Semesterende liegen'}
            start.setErrors(error)
            return error
        },
        makeProtocol: (output, semester) => {
            const values = createProtocol(output, {label: '', abbreviation: '', start: '', end: '', examStart: ''})
            return {
                ...values,
                start: format(semester?.start ?? new Date(values.start), 'yyyy-MM-dd'),
                end: format(semester?.end ?? new Date(values.end), 'yyyy-MM-dd'),
                examStart: format(semester?.examStart ?? new Date(values.examStart), 'yyyy-MM-dd')
            }
        },
        create: this.service.create,
        update: this.service.update
    }
    readonly deletable: Deletable<Semester> = {titleForDialog: semester => semester.label, delete: this.service.delete}
}
