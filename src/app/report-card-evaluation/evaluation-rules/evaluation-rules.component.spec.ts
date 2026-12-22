import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {Subject} from 'rxjs'
import {vi} from 'vitest'
import {EvaluationEntry, EvaluationPreview, EvaluationRule, LabworkRules} from '../../models/report-card-evaluation'
import {EvaluationRulesComponent} from './evaluation-rules.component'

const url = 'courses/c/evaluationRules'
const labworks = ['l']
const appointments: EvaluationEntry[] = [
    {index: 0, label: 'Einführung', types: ['Anwesenheitspflichtig']},
    {index: 1, label: 'Klassen', types: ['Anwesenheitspflichtig', 'Testat']},
    {index: 2, label: 'Vererbung', types: ['Anwesenheitspflichtig', 'Testat']}
]
const labwork = (id: string, rules: EvaluationRule[] = [], entries = appointments): LabworkRules => ({
    id,
    label: `Praktikum ${id}`,
    rules,
    entries
})

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
})

/** The first labwork is the one whose rules are shown. */
async function setup(...semester: [LabworkRules, ...LabworkRules[]]) {
    const takenOver = new Subject<EvaluationRule[]>()
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            {provide: MatDialog, useValue: {open: () => ({afterClosed: () => takenOver})}}
        ]
    })
    const http = TestBed.inject(HttpTestingController)
    const fixture = TestBed.createComponent(EvaluationRulesComponent)
    fixture.componentRef.setInput('labwork', {id: semester[0].id, course: {id: 'c'}, semester: {id: 's'}})
    const host: HTMLElement = fixture.nativeElement
    const pause = (ms = 0) => vi.advanceTimersByTimeAsync(ms)
    await pause()
    http.expectOne({method: 'GET', url: `${url}?semester=s`}).flush(semester)
    await pause()

    const button = (name: string) =>
        [...host.querySelectorAll('button')].find(b => b.textContent.toLowerCase().includes(name.toLowerCase()))!
    const numberField = (rule: number) => host.querySelectorAll<HTMLInputElement>('input[type=number]')[rule]
    const checkboxes = () => [...host.querySelectorAll<HTMLInputElement>('input[type=checkbox]')]
    const name = (checkbox: HTMLInputElement) => checkbox.labels![0].textContent.trim().split(' ')[1]
    return {
        http,
        takenOver,
        pause,
        numberField,
        text: () => host.textContent.replace(/\s+/g, ' '),
        saveable: () => button('Speichern').getAttribute('aria-disabled') !== 'true',
        click: async (name: string) => {
            button(name).click()
            await pause()
        },
        enter: async (rule: number, min: string) => {
            const field = numberField(rule)
            field.value = min
            field.dispatchEvent(new Event('input'))
            await pause()
        },
        toggle: async (option: string, field = 'Termine') => {
            const options = () => [...document.querySelectorAll<HTMLElement>('mat-option')]
            if (!options().length) host.querySelector<HTMLElement>(`[aria-label=${field}]`)!.click()
            await pause()
            options()
                .find(({textContent}) => textContent.includes(option))!
                .click()
            await pause()
        },
        closeOptions: async () => {
            document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click()
            await pause(300)
        },
        selected: () =>
            checkboxes()
                .filter(c => c.checked)
                .map(name),
        fixed: () =>
            checkboxes()
                .filter(c => c.disabled)
                .map(name),
        select: async (id: string) => {
            checkboxes()
                .find(c => name(c) === id)!
                .click()
            await pause()
        },
        /** Answers for the requested labworks in their order. */
        preview: async (...answers: Partial<EvaluationPreview>[]) => {
            const preview = http.expectOne({method: 'POST', url: `${url}/preview`})
            const {body} = preview.request
            const requested: string[] = body.labworks
            preview.flush(requested.map((labwork, i) => ({labwork, students: 10, passed: 0, met: [], ...answers[i]})))
            await pause()
            return body
        }
    }
}

it('previews the latest valid rules after a pause and drops answers to older ones', async () => {
    const {http, pause, text, enter, preview} = await setup(
        labwork('l', [
            {entryType: 'Testat', min: 1},
            {entryType: 'Anwesenheitspflichtig', min: 3}
        ])
    )
    await pause(300)
    await preview({passed: 4, met: [6, 5]})
    expect(text()).toContain('6 von 10 erfüllen das')
    expect(text()).toContain('4 von 10 Studierenden mit Notenheft bestehen.')

    await enter(1, '2')
    await pause(299)
    await enter(1, '1')
    expect(text()).toContain('6 von 10 erfüllen das')
    expect(text()).not.toContain('5 von 10 erfüllen das')
    await pause(300)
    const outdated = http.expectOne(`${url}/preview`)
    expect(outdated.request.body).toEqual({
        labworks,
        rules: [
            {entryType: 'Testat', min: 1},
            {entryType: 'Anwesenheitspflichtig', min: 1}
        ]
    })
    await enter(0, '2')
    expect(outdated.cancelled).toBe(true)
    await pause(300)
    await preview({passed: 1, met: [1, 9]})
    expect(text()).toContain('1 von 10 erfüllt das')
    expect(text()).toContain('9 von 10 erfüllen das')
    expect(text()).toContain('1 von 10 Studierenden mit Notenheft besteht.')

    await enter(0, '3')
    await pause(1000)
    expect(text()).toContain('Aus allen Terminen gibt es höchstens 2 Testate.')
    await enter(0, '')
    await pause(1000)
    expect(text()).toContain('Die Anzahl muss eine ganze Zahl ab 1 sein.')
    http.verify()
})

it('replaces all appointments with single ones and the other way round', async () => {
    const {pause, toggle, preview} = await setup(labwork('l', [{entryType: 'Testat', min: 1}]))
    await toggle('Termin 3')
    await pause(300)
    expect(await preview()).toEqual({labworks, rules: [{entryType: 'Testat', min: 1, entries: [2]}]})
    await toggle('Termin 2')
    await pause(300)
    expect(await preview()).toEqual({labworks, rules: [{entryType: 'Testat', min: 1, entries: [1, 2]}]})
    await toggle('Alle Termine')
    await pause(300)
    expect(await preview()).toEqual({labworks, rules: [{entryType: 'Testat', min: 1}]})
})

it('counts the attendance at an appointment without a certificate as one', async () => {
    const {http, pause, text, enter, toggle, closeOptions, click, preview} = await setup(
        labwork('l', [{entryType: 'Testat', min: 1}])
    )
    await enter(0, '3')
    expect(text()).toContain('Aus allen Terminen gibt es höchstens 2 Testate.')
    expect(text()).toContain('lassen sich auch Anwesenheiten auswählen')
    await toggle('Termin 1')
    expect(text()).toContain('Dabei zählt die Anwesenheit an Termin 1 (Einführung) als Testat.')
    await pause(300)
    const rules = [{entryType: 'Testat', min: 3, attendanceEntries: [0]}]
    expect(await preview({met: [7]})).toEqual({labworks, rules})
    expect(text()).toContain('7 von 10 erfüllen das')
    await toggle('Termin 2')
    await toggle('Termin 3')
    await click('Speichern')
    const saved = http.expectOne({method: 'PUT', url})
    expect(saved.request.body).toEqual({labworks, rules: [{...rules[0], entries: [1, 2]}]})
    saved.flush({labworks: 1})
    await closeOptions()
    await preview()

    await enter(0, '2')
    await toggle('Anwesenheiten', 'Abnahmeart')
    expect(text()).not.toContain('Anwesenheiten auswählen')
    expect(text()).not.toContain('Dabei zählt')
    await pause(300)
    expect(await preview()).toEqual({labworks, rules: [{entryType: 'Anwesenheitspflichtig', min: 2, entries: [1, 2]}]})
})

it('keeps changes made while saving and after a failure', async () => {
    const {http, pause, text, enter, click, saveable} = await setup(labwork('l', [{entryType: 'Testat', min: 1}]))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(text()).toContain('Gespeichert. Bestehende Ergebnisse ändern sich erst mit der nächsten Auswertung.')
    expect(saveable()).toBe(false)
    await enter(0, '2')
    expect(text()).toContain('Ungespeicherte Änderungen')
    await click('Speichern')
    await click('Speichern')
    const first = http.expectOne({method: 'PUT', url})
    expect(first.request.body).toEqual({labworks, rules: [{entryType: 'Testat', min: 2}]})
    await enter(0, '1')
    first.flush({labworks: 1})
    await pause()
    expect(text()).toContain('Ungespeicherte Änderungen')

    await click('Speichern')
    const second = http.expectOne({method: 'PUT', url})
    expect(second.request.body).toEqual({labworks, rules: [{entryType: 'Testat', min: 1}]})
    second.flush({message: 'nicht erreichbar'}, {status: 503, statusText: 'Service Unavailable'})
    await pause()
    expect(text()).toContain('Ungespeicherte Änderungen')
    expect(saveable()).toBe(true)
    await click('Verwerfen')
    expect(text()).not.toContain('Ungespeicherte Änderungen')
})

it('treats a number that cannot be read as a change', async () => {
    const {pause, text, enter, click, saveable, numberField, preview} = await setup(
        labwork('l', [{entryType: 'Testat', min: 1}])
    )
    await pause(300)
    await preview({met: [6]})
    vi.spyOn(numberField(0), 'validity', 'get').mockReturnValue({badInput: true} as ValidityState)
    await enter(0, '-')
    expect(text()).toContain('Die Anzahl muss eine ganze Zahl ab 1 sein.')
    expect(text()).toContain('Ungespeicherte Änderungen')
    expect(text()).not.toContain('erfüllen das')
    expect(saveable()).toBe(false)
    await click('Verwerfen')
    expect(numberField(0).value).toBe('1')
    expect(text()).toContain('6 von 10 erfüllen das')
    expect(text()).not.toContain('Ungespeicherte Änderungen')
})

it('shows a stored rule for an unused type and allows to remove it', async () => {
    const {http, pause, text, click, saveable} = await setup(labwork('l', [{entryType: 'Zusatzleistung', min: 2}]))
    await pause(1000)
    expect(text()).toContain('Zusatzleistungen')
    expect(text()).toContain('In den Notenheften ist keine Zusatzleistung vorgesehen.')
    await click('Löschen')
    await pause(1000)
    expect(text()).toContain('Es sind noch keine Regeln festgelegt.')
    expect(saveable()).toBe(true)
    await click('Speichern')
    expect(http.expectOne({method: 'PUT', url}).request.body).toEqual({labworks, rules: []})
    http.verify()
})

it('does not save rules from another labwork before missing appointments are resolved', async () => {
    const {http, takenOver, pause, text, click, toggle, saveable} = await setup(labwork('l'))
    await click('Aus anderem Praktikum übernehmen')
    takenOver.next([{entryType: 'Testat', min: 1, entries: [1, 7]}])
    await pause(1000)
    expect(text()).toContain('In den Notenheften ist an Termin 8 kein Testat vorgesehen.')
    expect(saveable()).toBe(false)
    await click('Speichern')
    http.verify()
    await toggle('Termin 8')
    expect(saveable()).toBe(true)
    await click('Speichern')
    const rules = [{entryType: 'Testat', min: 1, entries: [1]}]
    expect(http.expectOne({method: 'PUT', url}).request.body).toEqual({labworks, rules})
})

it('adds a rule that can be met and leads to its number', async () => {
    const {pause, click, preview} = await setup(labwork('l'))
    await click('Regel hinzufügen')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Anzahl')
    await pause(300)
    expect(await preview()).toEqual({labworks, rules: [{entryType: 'Testat', min: 1}]})
})

it('offers no rules without report cards', async () => {
    const {text} = await setup(labwork('l', [], []), labwork('m'))
    expect(text()).toContain('Für dieses Praktikum gibt es noch keine Notenhefte.')
    expect(text()).not.toContain('Regel hinzufügen')
})

it('applies new rules to all labworks of the semester that are not deselected', async () => {
    const semester = [labwork('m'), labwork('n'), labwork('o', [], [])]
    const {http, pause, text, click, selected, fixed, select, preview} = await setup(labwork('l'), ...semester)
    expect(selected()).toEqual(['l', 'm', 'n'])
    expect(fixed()).toEqual(['l', 'o'])
    expect(text()).toContain('Noch keine Notenhefte')
    await click('Regel hinzufügen')
    await pause(300)
    const rules = [{entryType: 'Testat', min: 1}]
    const requested = await preview({passed: 4, met: [5]}, {passed: 6, met: [7]}, {passed: 9, met: [9]})
    expect(requested).toEqual({labworks: ['l', 'm', 'n'], rules})
    expect(text()).toContain('21 von 30 erfüllen das')
    expect(text()).toContain('19 von 30 Studierenden mit Notenheft bestehen.')

    await select('m')
    expect(text()).toContain('6 von 10 würden bestehen')
    expect(text()).toContain('14 von 20 erfüllen das')
    expect(text()).toContain('13 von 20 Studierenden mit Notenheft bestehen.')
    await click('Für 2 Praktika speichern')
    const saved = http.expectOne({method: 'PUT', url})
    expect(saved.request.body).toEqual({labworks: ['l', 'n'], rules})
    saved.flush({labworks: 2})
    await pause(1000)
    expect(text()).toContain('Gespeichert.')
    expect(text()).toContain('Noch keine Regeln')
    expect(selected()).toEqual(['l', 'n'])
    http.verify()
})

it('replaces other rules only in labworks that are selected', async () => {
    const rules: EvaluationRule[] = [{entryType: 'Testat', min: 1}]
    const semester = [labwork('m', rules), labwork('n', [{entryType: 'Testat', min: 2}])]
    const {http, pause, text, click, selected, select, saveable} = await setup(labwork('l', rules), ...semester)
    expect(selected()).toEqual(['l', 'm'])
    expect(text()).toContain('Eigene Regeln')
    expect(saveable()).toBe(false)
    await select('n')
    expect(text()).toContain('Eigene Regeln werden ersetzt')
    await click('Verwerfen')
    expect(selected()).toEqual(['l', 'm'])
    expect(saveable()).toBe(false)

    await select('n')
    await click('Für 3 Praktika speichern')
    const saved = http.expectOne({method: 'PUT', url})
    expect(saved.request.body).toEqual({labworks: ['l', 'm', 'n'], rules})
    saved.flush({labworks: 3})
    await pause()
    expect(selected()).toEqual(['l', 'm', 'n'])
    expect(text()).not.toContain('Eigene Regeln')
})

it('leaves out deselected labworks after saving, even if they have the same rules', async () => {
    const rules: EvaluationRule[] = [{entryType: 'Testat', min: 1}]
    const semester = [labwork('m', rules), labwork('n', [{entryType: 'Testat', min: 2}])]
    const {http, pause, click, enter, selected, select} = await setup(labwork('l', rules), ...semester)
    await select('m')
    await select('n')
    await click('Für 2 Praktika speichern')
    const saved = http.expectOne({method: 'PUT', url})
    expect(saved.request.body).toEqual({labworks: ['l', 'n'], rules})
    saved.flush({labworks: 2})
    await pause()
    expect(selected()).toEqual(['l', 'n'])
    await enter(0, '2')
    await click('Für 2 Praktika speichern')
    expect(http.expectOne({method: 'PUT', url}).request.body).toEqual({
        labworks: ['l', 'n'],
        rules: [{entryType: 'Testat', min: 2}]
    })
})

it('does not save rules that nobody can meet in one of the selected labworks', async () => {
    const shorter = labwork('m', [], appointments.slice(0, 2))
    const {http, pause, text, click, enter, select, saveable, preview} = await setup(labwork('l'), shorter)
    await click('Regel hinzufügen')
    await enter(0, '2')
    expect(text()).toContain('Aus allen Terminen gibt es höchstens 1 Testat.')
    expect(saveable()).toBe(false)
    await pause(300)
    const rules = [{entryType: 'Testat', min: 2}]
    expect(await preview({passed: 6, met: [6]})).toEqual({labworks, rules})
    // A sum without one of the selected labworks would look complete.
    expect(text()).toContain('Die Vorschau erscheint, sobald die Regeln zu allen ausgewählten Praktika passen.')
    expect(text()).not.toMatch(/6 von 10 (erfüllen|Studierenden)/)
    await select('m')
    expect(text()).toContain('6 von 10 Studierenden mit Notenheft bestehen.')
    expect(saveable()).toBe(true)
    await click('Speichern')
    expect(http.expectOne({method: 'PUT', url}).request.body).toEqual({labworks, rules})
})
