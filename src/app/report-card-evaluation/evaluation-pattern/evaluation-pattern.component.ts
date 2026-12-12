import {dialogForm, numberField, selectField} from '../../shared-dialogs/forms/form.input'
import {Component, computed, inject, input} from '@angular/core'
import {ReportCardEvaluationPatternService} from '../../services/report-card-evaluation-pattern.service'
import {AbstractCrudComponent, Deletable} from '../../abstract-crud/abstract-crud.component'
import {CrudForm} from '../../abstract-crud/crud-form'
import {allPropertyTypes, ReportCardEvaluationPattern, ReportCardEvaluationPatternProtocol} from '../../models/report-card-evaluation'
import {allEntryTypes} from '../../models/assignment-plan.model'

@Component({
    selector: 'lwm-evaluation-pattern',
    templateUrl: './evaluation-pattern.component.html',
    styleUrls: ['./evaluation-pattern.component.scss'],
    imports: [AbstractCrudComponent]
})
export class EvaluationPatternComponent {
    private readonly service = inject(ReportCardEvaluationPatternService)

    readonly labworkId = input.required<string>()
    readonly courseId = input.required<string>()

    readonly evalPatterns = computed(() => this.service.getAll(this.courseId(), this.labworkId()))
    readonly form: CrudForm<ReportCardEvaluationPatternProtocol, ReportCardEvaluationPattern> = {
        dialog: (mode, pattern) => dialogForm(mode, 'Kriterium', {
            entryType: selectField('Bezeichnung', pattern?.entryType ?? 'Testat', allEntryTypes, !!pattern),
            property: selectField('Basis', pattern?.property ?? 'bool', allPropertyTypes(), !!pattern),
            min: numberField('Mindestens', pattern?.min)
        }, values => ({...values, labwork: this.labworkId()})),
        create: p => this.service.create(p, this.courseId()),
        update: (p, id) => this.service.update(p, id, this.courseId())
    }
    readonly deletable: Deletable<ReportCardEvaluationPattern> = {
        titleForDialog: pattern => pattern.entryType,
        delete: id => this.service.delete(id, this.courseId())
    }
}
