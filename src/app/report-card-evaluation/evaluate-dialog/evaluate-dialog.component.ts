import {NgTemplateOutlet} from '@angular/common'
import {Component, computed, inject, linkedSignal, signal} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {MatButton} from '@angular/material/button'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle
} from '@angular/material/dialog'
import {MatIcon} from '@angular/material/icon'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {map, of, switchMap} from 'rxjs'
import {LabworkAtom} from '../../models/labwork.model'
import {EvaluationPreview, EvaluationRule, LabworkRules} from '../../models/report-card-evaluation'
import {EvaluationRulesService} from '../../services/evaluation-rules.service'
import {formatUser} from '../../utils/component.utils'
import {sum} from '../../utils/functions'
import {
    labworkProblem,
    renamedEntries,
    ruleText,
    sameRules,
    toDraft
} from '../evaluation-rules/evaluation-rules-view-model'
import {LabworkSelectionComponent} from '../labwork-selection/labwork-selection.component'

/** The rules are those that were shown, in case someone changes them in the meantime. */
export type EvaluationDecision = 'editRules' | {labworks: string[]; rules: EvaluationRule[]; overwrite: boolean}

/**
 * Shows what an evaluation with the saved rules changes, before it is carried out. Labworks with the same rules belong
 * together, so all of them are evaluated unless deselected.
 */
@Component({
    selector: 'lwm-evaluate-dialog',
    templateUrl: './evaluate-dialog.component.html',
    styleUrls: ['./evaluate-dialog.component.scss'],
    imports: [
        LabworkSelectionComponent,
        MatButton,
        MatDialogActions,
        MatDialogClose,
        MatDialogContent,
        MatDialogTitle,
        MatIcon,
        MatRadioButton,
        MatRadioGroup,
        NgTemplateOutlet
    ]
})
export class EvaluateDialogComponent {
    private readonly service = inject(EvaluationRulesService)
    readonly labwork = inject<LabworkAtom>(MAT_DIALOG_DATA)

    readonly evaluation = rxResource({
        stream: () => {
            const {course, semester} = this.labwork
            return this.service.getAll(course.id, semester.id).pipe(switchMap(labworks => this.prepare(labworks)))
        }
    })
    readonly labworks = computed(() => (this.evaluation.hasValue() ? this.evaluation.value().labworks : []))
    readonly selected = linkedSignal<ReadonlySet<string>>(
        () => new Set(this.labworks().flatMap(({id, preview}) => (preview ? [id] : [])))
    )
    /** What changes in each of the selected labworks. */
    readonly previews = computed(() =>
        this.labworks().flatMap(({id, label, preview}) =>
            preview && this.selected().has(id) ? [{...preview, label}] : []
        )
    )
    readonly total = computed(() => {
        const total = (number: (preview: EvaluationPreview) => number) => sum(this.previews(), number)
        return {
            students: total(p => p.students),
            passed: total(p => p.passed),
            added: {passed: total(p => p.added.passed), failed: total(p => p.added.failed)},
            improved: total(p => p.improved.length),
            revoked: total(p => p.revoked.length),
            explicit: total(p => p.explicit),
            alreadyPassed: total(p => p.alreadyPassed)
        }
    })
    readonly overwrite = signal(false)
    /** How many have passed once the evaluation is carried out. */
    readonly passedAfterwards = computed(() => {
        const {alreadyPassed, added, improved, revoked} = this.total()
        return alreadyPassed + added.passed + improved - (this.overwrite() ? revoked : 0)
    })
    readonly decision = computed((): EvaluationDecision => ({
        labworks: this.previews().map(({labwork}) => labwork),
        rules: this.evaluation.value()!.rules,
        overwrite: this.overwrite()
    }))

    readonly formatUser = formatUser

    private prepare(semester: LabworkRules[]) {
        const {rules, entries} = semester.find(({id}) => id === this.labwork.id)!
        const drafts = rules.map(toDraft)
        const evaluation = {
            rules,
            sentences: rules.map(rule => ruleText(rule, entries)),
            reportCards: entries.length > 0,
            problem: labworkProblem(drafts, entries)
        }
        if (!rules.length || evaluation.problem) return of({...evaluation, labworks: []})

        const labworks = semester
            .filter(labwork => labwork.entries.length && sameRules(labwork.rules, rules))
            .map(({id, label, entries: there}) => ({
                id,
                label,
                problem: labworkProblem(drafts, there),
                hints: renamedEntries(drafts, there, entries)
            }))
        const fitting = labworks.filter(({problem}) => !problem).map(({id}) => id)
        return this.service.preview(this.labwork.course.id, fitting, rules).pipe(
            map(previews => ({
                ...evaluation,
                labworks: labworks.map(labwork => ({
                    ...labwork,
                    fixed: !!labwork.problem,
                    preview: previews.find(preview => preview.labwork === labwork.id)
                }))
            }))
        )
    }

    static instance(dialog: MatDialog, labwork: LabworkAtom) {
        return dialog.open<EvaluateDialogComponent, LabworkAtom, EvaluationDecision>(EvaluateDialogComponent, {
            width: '600px',
            data: labwork
        })
    }
}
