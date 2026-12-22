import {allEntryTypes, EntryType} from '../../models/assignment-plan.model'
import {EvaluationEntry, EvaluationPreview, EvaluationRule} from '../../models/report-card-evaluation'
import {sum} from '../../utils/functions'

/** Selected instead of single appointments while all of them count. No appointment has this index. */
export const allEntries = Infinity

/** A rule while it is being edited. The number is null as long as its field is empty. */
export interface RuleDraft {
    entryType: EntryType
    min: number | null
    entries: number[]
}

export interface RuleProblem {
    field: keyof RuleDraft
    message: string
}

const ascending = (a: number, b: number) => a - b

export const toDraft = ({entryType, min, entries}: EvaluationRule): RuleDraft => ({
    entryType,
    min,
    entries: entries ? [...entries].sort(ascending) : [allEntries]
})

/** Expects a draft without problems. */
export const toRule = ({entryType, min, entries}: RuleDraft): EvaluationRule => ({
    entryType,
    min: min!,
    ...(entries.includes(allEntries) ? {} : {entries})
})

export const sameRules = <T extends EvaluationRule | RuleDraft>(a: T[], b: T[]) =>
    JSON.stringify(a) === JSON.stringify(b)

// What a type counts, so that a rule reads like a sentence.
const wording: Record<EntryType, {one: string; many: string; none: string}> = {
    Testat: {one: 'Testat', many: 'Testate', none: 'kein Testat'},
    Anwesenheitspflichtig: {one: 'Anwesenheit', many: 'Anwesenheiten', none: 'keine Anwesenheit'},
    Bonus: {one: 'Bonuspunkt', many: 'Bonuspunkte', none: 'kein Bonus'},
    Zusatzleistung: {one: 'Zusatzleistung', many: 'Zusatzleistungen', none: 'keine Zusatzleistung'}
}

const list = new Intl.ListFormat('de')

export const unitText = (type: EntryType, count: number | null) => wording[type][count === 1 ? 'one' : 'many']

export function entryText(index: number, appointments: EvaluationEntry[]) {
    const label = appointments.find(a => a.index === index)?.label
    return `Termin ${index + 1}${label ? ` (${label})` : ''}`
}

/** Continues a sentence after "aus". */
export function entriesText(entries: number[], appointments: EvaluationEntry[]) {
    if (entries.includes(allEntries)) return 'allen Terminen'
    if (entries.length === 1) return entryText(entries[0], appointments)
    return `den Terminen ${list.format(entries.map(index => `${index + 1}`))}`
}

export function ruleText(rule: EvaluationRule, appointments: EvaluationEntry[]) {
    const {entryType, min, entries} = toDraft(rule)
    return `Mindestens ${min} ${unitText(entryType, min)} aus ${entriesText(entries, appointments)}`
}

export const availableTypes = (appointments: EvaluationEntry[]) =>
    allEntryTypes.filter(type => appointments.some(a => a.types.includes(type)))

const available = (type: EntryType, appointments: EvaluationEntry[]) =>
    appointments.filter(a => a.types.includes(type)).map(a => a.index)

/**
 * The appointments to choose from. Selected ones are always among them. Otherwise a rule could contain
 * appointments that the report cards do not have, without anyone being able to see or remove them.
 */
export function entryOptions({entryType, entries}: RuleDraft, appointments: EvaluationEntry[]) {
    const known = new Set(available(entryType, appointments))
    return [...new Set([...known, ...entries.filter(index => index !== allEntries)])]
        .sort(ascending)
        .map(index => ({index, text: entryText(index, appointments), missing: !known.has(index)}))
}

/** Single appointments replace "Alle Termine" and the other way round. Without any, all of them count again. */
export function changeEntries(previous: number[], selected: number[]) {
    const single = selected.filter(index => index !== allEntries)
    const chosenAll = selected.includes(allEntries) && !previous.includes(allEntries)
    return chosenAll || !single.length ? [allEntries] : single
}

export const numberProblem = 'Die Anzahl muss eine ganze Zahl ab 1 sein.'

/** The first reason why nobody can meet a rule. */
export function ruleProblem(
    {entryType, min, entries}: RuleDraft,
    appointments: EvaluationEntry[]
): RuleProblem | undefined {
    const {none} = wording[entryType]
    const known = available(entryType, appointments)
    if (!known.length) return {field: 'entryType', message: `In den Notenheften ist ${none} vorgesehen.`}

    const selected = entries.includes(allEntries) ? known : entries
    const missing = selected.filter(index => !known.includes(index))
    if (missing.length) {
        const where = entriesText(missing, appointments)
        return {field: 'entries', message: `In den Notenheften ist an ${where} ${none} vorgesehen.`}
    }

    if (min === null || !Number.isInteger(min) || min < 1) return {field: 'min', message: numberProblem}

    // An appointment can bring any number of points, but only one pass of every other type.
    if (entryType !== 'Bonus' && min > selected.length) {
        const limit = `${selected.length} ${unitText(entryType, selected.length)}`
        return {field: 'min', message: `Aus ${entriesText(entries, appointments)} gibt es höchstens ${limit}.`}
    }
    return undefined
}

/** Why nobody can meet the rules in a labwork with these appointments. */
export const labworkProblem = (rules: RuleDraft[], appointments: EvaluationEntry[]) =>
    appointments.length
        ? rules.map(rule => ruleProblem(rule, appointments)).find(problem => problem)?.message
        : 'Noch keine Notenhefte'

/** Selected appointments that have another name here than in another labwork with the same rules. */
export function renamedEntries(
    rules: Pick<EvaluationRule, 'entries'>[],
    there: EvaluationEntry[],
    here: EvaluationEntry[]
) {
    const selected = new Set(rules.flatMap(({entries = []}) => entries))
    return there.flatMap(({index, label}) => {
        const labelHere = here.find(a => a.index === index)?.label
        return selected.has(index) && labelHere && labelHere !== label
            ? [`Termin ${index + 1} heißt dort „${label}“ und hier „${labelHere}“.`]
            : []
    })
}

/** The numbers of at least one labwork together. */
export const inTotal = (previews: EvaluationPreview[]) => ({
    students: sum(previews, p => p.students),
    passed: sum(previews, p => p.passed),
    met: previews[0].met.map((_, rule) => sum(previews, p => p.met[rule]))
})
