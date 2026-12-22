import {
    afterNextRender,
    Component,
    computed,
    ElementRef,
    inject,
    Injector,
    input,
    linkedSignal,
    signal,
    viewChildren
} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {applyEach, form, FormField, validateTree} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {ErrorStateMatcher, MatOptgroup, MatOption} from '@angular/material/core'
import {MatDialog} from '@angular/material/dialog'
import {MatFormField} from '@angular/material/form-field'
import {MatIcon} from '@angular/material/icon'
import {MatInput} from '@angular/material/input'
import {MatSelect, MatSelectTrigger} from '@angular/material/select'
import {catchError, EMPTY, finalize, map, switchMap, timer} from 'rxjs'
import {LabworkAtom} from '../../models/labwork.model'
import {EvaluationPreview, LabworkRules} from '../../models/report-card-evaluation'
import {EvaluationRulesService} from '../../services/evaluation-rules.service'
import {LoadingService} from '../../services/loading.service'
import {TableActionButtonComponent} from '../../table-action-button/table-action-button.component'
import {LabworkOption, LabworkSelectionComponent} from '../labwork-selection/labwork-selection.component'
import {
    allEntries,
    attendanceAt,
    attendanceOptions,
    attendanceText,
    availableTypes,
    changeEntries,
    entriesFor,
    entriesText,
    entryOptions,
    inTotal,
    labworkProblem,
    numberProblem,
    renamedEntries,
    RuleDraft,
    ruleProblem,
    sameRules,
    toDraft,
    toRule,
    unitText
} from './evaluation-rules-view-model'
import {RulesTakeoverDialogComponent} from './takeover-dialog/rules-takeover-dialog.component'

/** Previews only say something about the rules they were made for. */
interface DraftPreview {
    rules: RuleDraft[]
    labworks: EvaluationPreview[]
}

@Component({
    selector: 'lwm-evaluation-rules',
    templateUrl: './evaluation-rules.component.html',
    styleUrls: ['./evaluation-rules.component.scss'],
    imports: [
        FormField,
        LabworkSelectionComponent,
        MatButton,
        MatFormField,
        MatIcon,
        MatInput,
        MatOptgroup,
        MatOption,
        MatSelect,
        MatSelectTrigger,
        TableActionButtonComponent
    ],
    // Rules from another labwork can be wrong without anyone having touched them.
    providers: [
        {
            provide: ErrorStateMatcher,
            useValue: {
                isErrorState: () => false,
                isSignalErrorState: field => !!field?.().invalid()
            } satisfies ErrorStateMatcher
        }
    ]
})
export class EvaluationRulesComponent {
    private readonly service = inject(EvaluationRulesService)
    private readonly loading = inject(LoadingService)
    private readonly dialog = inject(MatDialog)
    private readonly injector = inject(Injector)

    readonly labwork = input.required<LabworkAtom>()

    /** The rules of all labworks in the semester. */
    readonly evaluationRules = rxResource({
        params: this.labwork,
        stream: ({params: {course, semester}}) => this.service.getAll(course.id, semester.id)
    })
    readonly labworks = computed(() => (this.evaluationRules.hasValue() ? this.evaluationRules.value() : []))
    readonly appointments = computed(() => this.labworks().find(({id}) => id === this.labwork().id)?.entries ?? [])
    readonly types = computed(() => availableTypes(this.appointments()))

    private readonly loaded = computed(
        () => new Map(this.labworks().map(({id, rules}) => [id, rules.map(toDraft)] as const))
    )
    // Saving leaves the draft alone, so changes made in the meantime are not lost.
    readonly draft = linkedSignal(() => this.loaded().get(this.labwork().id) ?? [])
    private readonly saved = linkedSignal(this.loaded)
    private readonly savedHere = computed(() => this.saved().get(this.labwork().id) ?? [])

    /** Labworks with the same rules belong together, so changes are meant for all of them unless deselected. */
    private readonly alike = computed(() => {
        const alike = this.labworks().filter(({id}) => sameRules(this.saved().get(id)!, this.savedHere()))
        return new Set(alike.filter(({entries}) => entries.length).map(({id}) => id))
    })
    readonly selected = linkedSignal<ReadonlySet<string>>(this.alike)

    readonly rules = form(this.draft, rules =>
        applyEach(rules, rule =>
            validateTree(rule, ({value, fieldTree}) => {
                const problem = ruleProblem(value(), this.appointments())
                return problem && {kind: 'rule', message: problem.message, fieldTree: fieldTree[problem.field]}
            })
        )
    )

    /** Why labworks cannot have the rules. Problems in this one are shown next to the rule. */
    readonly problems = computed(() => {
        const rules = this.rules().valid() ? this.draft() : []
        return new Map(this.labworks().map(({id, entries}) => [id, labworkProblem(rules, entries)] as const))
    })

    /** Whether all selected labworks can have the rules. */
    readonly suitable = computed(() => [...this.selected()].every(id => !this.problems().get(id)))

    // The draft does not contain what a number field cannot read.
    readonly unsaved = computed(
        () =>
            [...this.selected()].some(id => !sameRules(this.saved().get(id)!, this.draft())) ||
            this.rules()
                .errorSummary()
                .some(({kind}) => kind === 'parse')
    )
    readonly saving = signal(false)
    readonly canSave = computed(() => this.unsaved() && this.rules().valid() && this.suitable() && !this.saving())

    // It includes labworks that are not selected, so that selecting them needs no other request.
    readonly preview = rxResource({
        params: () => {
            const labworks = this.labworks().filter(({id}) => !this.problems().get(id))
            return this.draft().length && this.rules().valid()
                ? {rules: this.draft(), labworks: labworks.map(({id}) => id)}
                : undefined
        },
        stream: ({params: {rules, labworks}}) =>
            timer(300).pipe(
                switchMap(() => this.service.preview(this.labwork().course.id, labworks, rules.map(toRule))),
                map((labworks): DraftPreview => ({rules, labworks}))
            )
    })
    // The numbers of unchanged rules stay visible until the next preview arrives.
    private readonly latestPreview = linkedSignal<DraftPreview | undefined, DraftPreview | undefined>({
        source: () => (this.preview.hasValue() ? this.preview.value() : undefined),
        computation: (current, previous) => current ?? previous?.value
    })
    /** The latest numbers of the selected labworks together, unless one of them is missing. */
    readonly total = computed(() => {
        if (!this.suitable()) return undefined
        const previews = this.latestPreview()?.labworks.filter(({labwork}) => this.selected().has(labwork))
        return previews?.length ? inTotal(previews) : undefined
    })

    readonly options = computed(() =>
        this.labworks().map((labwork): LabworkOption => {
            const {id, label, entries} = labwork
            const fixed = this.saving() || !entries.length
            const problem = this.problems().get(id)
            return problem
                ? {id, label, fixed, problem}
                : {id, label, fixed, preview: this.result(id), hints: this.hints(labwork)}
        })
    )

    private readonly numberFields = viewChildren<ElementRef<HTMLInputElement>>('number')

    readonly allEntries = allEntries
    readonly numberProblem = numberProblem
    readonly attendanceAt = attendanceAt
    readonly attendanceOptions = attendanceOptions
    readonly attendanceText = attendanceText
    readonly changeEntries = changeEntries
    readonly entriesFor = entriesFor
    readonly entriesText = entriesText
    readonly entryOptions = entryOptions
    readonly unitText = unitText

    /** How many students meet a rule, unless it changed since the latest preview. */
    met(rule: RuleDraft) {
        return this.total()?.met[this.latestPreview()!.rules.indexOf(rule)]
    }

    /** How many students of a labwork meet all rules. */
    private result(labwork: string) {
        const shown = this.draft().length && this.rules().valid() && !this.preview.error()
        return shown ? this.latestPreview()?.labworks.find(preview => preview.labwork === labwork) : undefined
    }

    /** What to consider before a labwork gets the rules. */
    private hints({id, entries}: LabworkRules) {
        const hints = renamedEntries(this.draft(), entries, this.appointments())
        if (this.alike().has(id)) return hints
        const selected = this.selected().has(id)
        if (!this.saved().get(id)!.length) return selected ? hints : ['Noch keine Regeln', ...hints]
        return [selected ? 'Eigene Regeln werden ersetzt' : 'Eigene Regeln', ...hints]
    }

    add() {
        const types = this.types()
        const entryType = types.includes('Testat') ? 'Testat' : types[0]
        this.draft.update(rules => [...rules, {entryType, min: 1, entries: [allEntries]}])
        afterNextRender(
            () => {
                const field = this.numberFields().at(-1)?.nativeElement
                field?.focus()
                field?.select()
            },
            {injector: this.injector}
        )
    }

    remove(index: number) {
        this.draft.update(rules => rules.filter((_, i) => i !== index))
    }

    takeOver() {
        RulesTakeoverDialogComponent.instance(this.dialog, {labwork: this.labwork(), appointments: this.appointments()})
            .afterClosed()
            .subscribe(rules => {
                if (rules) this.rules().reset(rules.map(toDraft))
            })
    }

    discard() {
        this.rules().reset(this.savedHere())
        this.selected.set(this.alike())
    }

    save() {
        if (!this.canSave()) return
        const [labworks, rules] = [[...this.selected()], this.draft()]
        this.saving.set(true)
        // Leaving the page does not cancel the request.
        this.service
            .save(this.labwork().course.id, labworks, rules.map(toRule))
            .pipe(
                this.loading.withSpinning(),
                catchError(() => EMPTY),
                finalize(() => this.saving.set(false))
            )
            .subscribe(() => {
                this.saved.update(saved => new Map([...saved, ...labworks.map(id => [id, rules] as const)]))
                // Labworks that were left out stay out, even if they already have the same rules.
                this.selected.set(new Set(labworks))
            })
    }
}
