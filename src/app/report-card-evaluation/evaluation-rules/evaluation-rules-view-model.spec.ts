import {EvaluationEntry, EvaluationRule} from '../../models/report-card-evaluation'
import {
    allEntries,
    availableTypes,
    changeEntries,
    entryOptions,
    renamedEntries,
    RuleDraft,
    ruleProblem,
    ruleText,
    toDraft,
    toRule
} from './evaluation-rules-view-model'

const appointments: EvaluationEntry[] = [
    {index: 0, label: 'Einführung', types: ['Anwesenheitspflichtig']},
    {index: 1, label: 'Klassen', types: ['Anwesenheitspflichtig', 'Testat', 'Bonus']},
    {index: 2, label: 'Vererbung', types: ['Anwesenheitspflichtig', 'Testat', 'Bonus']}
]
const all: RuleDraft = {entryType: 'Testat', min: 2, entries: [allEntries]}

it.each<[string, Partial<RuleDraft>, string | undefined]>([
    ['as many as there are', {}, undefined],
    ['more than there are', {min: 3}, 'Aus allen Terminen gibt es höchstens 2 Testate.'],
    ['more than selected', {entries: [1]}, 'Aus Termin 2 (Klassen) gibt es höchstens 1 Testat.'],
    ['more points than appointments', {entryType: 'Bonus', min: 100}, undefined],
    ['an empty number', {min: null}, 'Die Anzahl muss eine ganze Zahl ab 1 sein.'],
    ['zero', {min: 0}, 'Die Anzahl muss eine ganze Zahl ab 1 sein.'],
    ['a fraction', {entryType: 'Bonus', min: 2.5}, 'Die Anzahl muss eine ganze Zahl ab 1 sein.'],
    ['an unused type', {entryType: 'Zusatzleistung'}, 'In den Notenheften ist keine Zusatzleistung vorgesehen.'],
    [
        'appointments without the type or that do not exist',
        {entries: [0, 1, 7]},
        'In den Notenheften ist an den Terminen 1 und 8 kein Testat vorgesehen.'
    ]
])('checks whether a rule can be met: %s', (_, change, message) => {
    expect(ruleProblem({...all, ...change}, appointments)?.message).toBe(message)
})

it('counts all appointments or single ones, but never both or none', () => {
    expect(changeEntries([allEntries], [allEntries, 1])).toEqual([1])
    expect(changeEntries([1], [1, 2])).toEqual([1, 2])
    expect(changeEntries([1, 2], [allEntries, 1, 2])).toEqual([allEntries])
    expect(changeEntries([1], [])).toEqual([allEntries])
})

it('leaves the appointments out of a rule that counts all of them', () => {
    const rules: EvaluationRule[] = [
        {entryType: 'Testat', min: 2},
        {entryType: 'Bonus', min: 100, entries: [1, 2]}
    ]
    expect(rules.map(rule => toRule(toDraft(rule)))).toStrictEqual(rules)
})

it('reads like a sentence', () => {
    const texts = [
        ruleText({entryType: 'Testat', min: 2}, appointments),
        ruleText({entryType: 'Anwesenheitspflichtig', min: 1, entries: [0]}, appointments),
        ruleText({entryType: 'Bonus', min: 100, entries: [7, 1, 2]}, appointments)
    ]
    expect(texts).toEqual([
        'Mindestens 2 Testate aus allen Terminen',
        'Mindestens 1 Anwesenheit aus Termin 1 (Einführung)',
        'Mindestens 100 Bonuspunkte aus den Terminen 2, 3 und 8'
    ])
})

it('offers what the report cards contain and keeps other selected appointments visible', () => {
    expect(availableTypes(appointments)).toEqual(['Anwesenheitspflichtig', 'Testat', 'Bonus'])
    expect(entryOptions(all, appointments).map(({index}) => index)).toEqual([1, 2])
    expect(entryOptions({...all, entries: [0, 2]}, appointments)).toEqual([
        {index: 0, text: 'Termin 1 (Einführung)', missing: true},
        {index: 1, text: 'Termin 2 (Klassen)', missing: false},
        {index: 2, text: 'Termin 3 (Vererbung)', missing: false}
    ])
})

it('points out selected appointments with another name', () => {
    const there = appointments.map(a => ({...a, label: a.index === 0 ? a.label : `Alt ${a.index}`}))
    const rules: EvaluationRule[] = [
        {entryType: 'Testat', min: 1},
        {entryType: 'Anwesenheitspflichtig', min: 1, entries: [0, 1]},
        {entryType: 'Testat', min: 1, entries: [1]}
    ]
    expect(renamedEntries(rules, there, appointments)).toEqual(['Termin 2 heißt dort „Alt 1“ und hier „Klassen“.'])
})
