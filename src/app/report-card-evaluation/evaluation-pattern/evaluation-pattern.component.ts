import {Component, computed, inject, input} from '@angular/core'
import {ReportCardEvaluationPatternService} from '../../services/report-card-evaluation-pattern.service'
import {AbstractCrudComponent, Deletable} from '../../abstract-crud/abstract-crud.component'
import {CrudForm} from '../../abstract-crud/crud-form'
import {createProtocol} from '../../models/protocol.model'
import {allPropertyTypes, ReportCardEvaluationPattern, ReportCardEvaluationPatternProtocol} from '../../models/report-card-evaluation'
import {FormInputString} from '../../shared-dialogs/forms/form.input.string'
import {FormInputNumber} from '../../shared-dialogs/forms/form.input.number'
import {allEntryTypes} from '../../models/assignment-plan.model'
import {FormInputSelect} from '../../shared-dialogs/forms/form.input.select'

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
        title: 'Kriterium',
        fields: [
            {
                attr: 'entryType', title: 'Bezeichnung', fixedOnEdit: true,
                input: e => e ? new FormInputString(e.entryType) : new FormInputSelect('Testat', allEntryTypes())
            },
            {
                attr: 'property', title: 'Basis', fixedOnEdit: true,
                input: e => e ? new FormInputString(e.property) : new FormInputSelect('bool', allPropertyTypes())
            },
            {attr: 'min', title: 'Mindestens', input: e => new FormInputNumber(e?.min ?? 0)}
        ],
        makeProtocol: (output, pattern) => createProtocol(output, {
            labwork: this.labworkId(), entryType: pattern?.entryType ?? 'Testat', property: pattern?.property ?? 'bool', min: 0
        }),
        create: p => this.service.create(p, this.courseId()),
        update: (p, id) => this.service.update(p, id, this.courseId())
    }
    readonly deletable: Deletable<ReportCardEvaluationPattern> = {
        titleForDialog: pattern => pattern.entryType,
        delete: id => this.service.delete(id, this.courseId())
    }
}
