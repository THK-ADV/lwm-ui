import {allEntryTypes, EntryType} from '../../models/assignment-plan.model'
import {EvaluationEntry, EvaluationPreview, EvaluationRule} from '../../models/report-card-evaluation'
import {sum} from '../../utils/functions'

/** Selected instead of single appointments while all of them count. No appointment has this index. */
export const allEntries = Infinity

/** Selected when the attendance at an appointment counts as `Testat`. No appointment has a negative index. */
export const attendanceAt = (index: number) => -1 - index

/**
 * A rule while it is being edited. The number is null as long as its field is empty. The entries hold everything that
 * is selected: single appointments or `allEntries`, followed by attendances.
 */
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

const withoutAttendances = (entries: number[]) => entries.filter(entry => entry >= 0)

/** The appointments whose attendance is selected. */
const attended = (entries: number[]) => entries.filter(entry => entry < 0).map(attendanceAt)

export const toDraft = ({entryType, min, entries, attendanceEntries = []}: EvaluationRule): RuleDraft => ({
    entryType,
    min,
    entries: [
        ...(entries ? [...entries].sort(ascending) : [allEntries]),
        ...[...attendanceEntries].sort(ascending).map(attendanceAt)
    ]
})

/** Expects a draft without problems. */
export function toRule({entryType, min, entries}: RuleDraft): EvaluationRule {
    const attendanceEntries = attended(entries)
    return {
        entryType,
        min: min!,
        ...(entries.includes(allEntries) ? {} : {entries: withoutAttendances(entries)}),
        ...(attendanceEntries.length ? {attendanceEntries} : {})
    }
}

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

/** Continues a sentence after "aus" or "an". Selected attendances are left to `attendanceText`. */
export function entriesText(entries: number[], appointments: EvaluationEntry[]) {
    if (entries.includes(allEntries)) return 'allen Terminen'
    const single = withoutAttendances(entries)
    if (single.length === 1) return entryText(single[0], appointments)
    return `den Terminen ${list.format(single.map(index => `${index + 1}`))}`
}

/** Which attendances are selected. */
export function attendanceText(entries: number[], appointments: EvaluationEntry[]) {
    const indices = attended(entries)
    return indices.length ? `die Anwesenheit an ${entriesText(indices, appointments)}` : undefined
}

export function ruleText(rule: EvaluationRule, appointments: EvaluationEntry[]) {
    const {entryType, min, entries} = toDraft(rule)
    const text = `Mindestens ${min} ${unitText(entryType, min)} aus ${entriesText(entries, appointments)}`
    const attendance = attendanceText(entries, appointments)
    return attendance ? `${text}, wobei ${attendance} als Testat zählt` : text
}

export const availableTypes = (appointments: EvaluationEntry[]) =>
    allEntryTypes.filter(type => appointments.some(a => a.types.includes(type)))

const available = (type: EntryType, appointments: EvaluationEntry[]) =>
    appointments.filter(a => a.types.includes(type)).map(a => a.index)

/** An attendance next to a `Testat` would count the appointment twice. */
const attendanceOnly = (appointments: EvaluationEntry[]) =>
    appointments
        .filter(({types}) => types.includes('Anwesenheitspflichtig') && !types.includes('Testat'))
        .map(({index}) => index)

/**
 * Selected appointments are always among the options. Otherwise a rule could contain appointments that do not suit the
 * report cards, without anyone being able to see or remove them.
 */
const options = (suitable: number[], selected: number[], appointments: EvaluationEntry[]) =>
    [...new Set([...suitable, ...selected])]
        .sort(ascending)
        .map(index => ({index, text: entryText(index, appointments), unsuitable: !suitable.includes(index)}))

/** The appointments to choose from. */
export const entryOptions = ({entryType, entries}: RuleDraft, appointments: EvaluationEntry[]) =>
    options(
        available(entryType, appointments),
        withoutAttendances(entries).filter(index => index !== allEntries),
        appointments
    )

/** The appointments whose attendance can count as `Testat`. */
export const attendanceOptions = ({entryType, entries}: RuleDraft, appointments: EvaluationEntry[]) =>
    entryType === 'Testat' ? options(attendanceOnly(appointments), attended(entries), appointments) : []

/**
 * Single appointments replace "Alle Termine" and the other way round. Without any, all of them count again. Attendances
 * go with both.
 */
export function changeEntries(previous: number[], selected: number[]) {
    const single = withoutAttendances(selected).filter(index => index !== allEntries)
    const chosenAll = selected.includes(allEntries) && !previous.includes(allEntries)
    return [...(chosenAll || !single.length ? [allEntries] : single), ...selected.filter(entry => entry < 0)]
}

/** What stays selected when a rule gets another type. */
export const entriesFor = (type: EntryType, entries: number[]) =>
    type === 'Testat' ? entries : withoutAttendances(entries)

export const numberProblem = 'Die Anzahl muss eine ganze Zahl ab 1 sein.'

/** The first reason why nobody can meet a rule. */
export function ruleProblem(
    {entryType, min, entries}: RuleDraft,
    appointments: EvaluationEntry[]
): RuleProblem | undefined {
    const {none} = wording[entryType]
    const known = available(entryType, appointments)
    if (!known.length) return {field: 'entryType', message: `In den Notenheften ist ${none} vorgesehen.`}

    const selected = entries.includes(allEntries) ? known : withoutAttendances(entries)
    const missing = selected.filter(index => !known.includes(index))
    if (missing.length) {
        const where = entriesText(missing, appointments)
        return {field: 'entries', message: `In den Notenheften ist an ${where} ${none} vorgesehen.`}
    }

    const attendances = attended(entries)
    const suitable = attendanceOnly(appointments)
    const unsuitable = attendances.filter(index => !suitable.includes(index))
    if (unsuitable.length) {
        const where = entriesText(unsuitable, appointments)
        return {
            field: 'entries',
            message: `Die Anwesenheit an ${where} kann nicht zählen. Das geht nur an Terminen mit Anwesenheit und ohne Testat.`
        }
    }

    if (min === null || !Number.isInteger(min) || min < 1) return {field: 'min', message: numberProblem}

    // An appointment can bring any number of points, but only one pass of every other type.
    const limit = selected.length + attendances.length
    if (entryType !== 'Bonus' && min > limit) {
        const from = attendances.length ? 'Zusammen mit der Anwesenheit' : `Aus ${entriesText(entries, appointments)}`
        return {field: 'min', message: `${from} gibt es höchstens ${limit} ${unitText(entryType, limit)}.`}
    }
    return undefined
}

/** Why nobody can meet the rules in a labwork with these appointments. */
export const labworkProblem = (rules: RuleDraft[], appointments: EvaluationEntry[]) =>
    appointments.length
        ? rules.map(rule => ruleProblem(rule, appointments)).find(problem => problem)?.message
        : 'Noch keine Notenhefte'

/** Selected appointments that have another name here than in another labwork with the same rules. */
export function renamedEntries(rules: RuleDraft[], there: EvaluationEntry[], here: EvaluationEntry[]) {
    const selected = new Set(rules.flatMap(({entries}) => [...entries, ...attended(entries)]))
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
