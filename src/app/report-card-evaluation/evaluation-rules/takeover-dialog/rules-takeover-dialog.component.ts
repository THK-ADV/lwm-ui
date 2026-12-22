import {Component, computed, inject, signal} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {MatButton} from '@angular/material/button'
import {MatOption} from '@angular/material/core'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle
} from '@angular/material/dialog'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatSelect} from '@angular/material/select'
import {map} from 'rxjs'
import {LabworkAtom} from '../../../models/labwork.model'
import {EvaluationEntry, EvaluationRule} from '../../../models/report-card-evaluation'
import {EvaluationRulesService} from '../../../services/evaluation-rules.service'
import {LabworkService} from '../../../services/labwork.service'
import {dateOrderingDESC} from '../../../utils/functions'
import {renamedEntries, ruleProblem, ruleText, toDraft} from '../evaluation-rules-view-model'

interface TakeoverData {
    labwork: LabworkAtom
    appointments: EvaluationEntry[]
}

@Component({
    selector: 'lwm-rules-takeover-dialog',
    templateUrl: './rules-takeover-dialog.component.html',
    styleUrls: ['./rules-takeover-dialog.component.scss'],
    imports: [
        MatButton,
        MatDialogActions,
        MatDialogClose,
        MatDialogContent,
        MatDialogTitle,
        MatFormField,
        MatLabel,
        MatOption,
        MatSelect
    ]
})
export class RulesTakeoverDialogComponent {
    private readonly service = inject(EvaluationRulesService)
    private readonly labworkService = inject(LabworkService)
    private readonly target = inject<TakeoverData>(MAT_DIALOG_DATA)

    readonly labworks = rxResource({
        stream: () =>
            this.labworkService
                .getAll(this.target.labwork.course.id)
                .pipe(
                    map(labworks =>
                        labworks
                            .filter(l => l.id !== this.target.labwork.id)
                            .sort(
                                (a, b) =>
                                    dateOrderingDESC(a.semester.start, b.semester.start) ||
                                    a.label.localeCompare(b.label)
                            )
                    )
                )
    })
    readonly selected = signal<LabworkAtom | undefined>(undefined)
    readonly source = rxResource({
        params: this.selected,
        stream: ({params: labwork}) => this.service.get(labwork)
    })
    readonly takeover = computed(() => {
        if (!this.source.hasValue()) return undefined
        const {appointments} = this.target
        const {rules, entries} = this.source.value()
        return {
            rules,
            sentences: rules.map(rule => ({
                text: ruleText(rule, entries),
                problem: ruleProblem(toDraft(rule), appointments)?.message
            })),
            renamed: renamedEntries(rules.map(toDraft), entries, appointments)
        }
    })

    static instance(dialog: MatDialog, data: TakeoverData) {
        return dialog.open<RulesTakeoverDialogComponent, TakeoverData, EvaluationRule[]>(RulesTakeoverDialogComponent, {
            width: '560px',
            data
        })
    }
}
