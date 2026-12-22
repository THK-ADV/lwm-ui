import {dialogForm, dateField, textField} from '../shared-dialogs/forms/form.input'
import {Component, inject} from '@angular/core'
import {Semester, SemesterProtocol} from '../models/semester.model'
import {CrudForm} from '../abstract-crud/crud-form'
import {SemesterService} from '../services/semester.service'
import {format} from '../utils/lwmdate-adapter'
import {AbstractCrudComponent} from '../abstract-crud/abstract-crud.component'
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
        dialog: (mode, semester) =>
            dialogForm(
                mode,
                'Semester',
                {
                    label: textField('Bezeichnung', semester?.label),
                    abbreviation: textField('Abkürzung', semester?.abbreviation),
                    start: dateField('Semesterstart', semester?.start, !!semester),
                    end: dateField('Semesterende', semester?.end, !!semester),
                    examStart: dateField('Beginn 1. Prüfungsphase', semester?.examStart, !!semester)
                },
                values => ({
                    ...values,
                    start: format(values.start, 'yyyy-MM-dd'),
                    end: format(values.end, 'yyyy-MM-dd'),
                    examStart: format(values.examStart, 'yyyy-MM-dd')
                }),
                group => {
                    const {start, end} = group.value
                    return start && end && start >= end
                        ? {start: 'Semesterstart muss vor dem Semesterende liegen'}
                        : null
                }
            ),
        create: this.service.create,
        update: this.service.update
    }
}
