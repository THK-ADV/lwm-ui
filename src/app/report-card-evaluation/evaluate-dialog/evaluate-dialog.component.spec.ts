import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {vi} from 'vitest'
import {EvaluationEntry, EvaluationPreview, EvaluationRule, LabworkRules} from '../../models/report-card-evaluation'
import {EvaluateDialogComponent} from './evaluate-dialog.component'

const rulesUrl = 'courses/c/evaluationRules?semester=s'
const previewUrl = 'courses/c/evaluationRules/preview'
const appointments: EvaluationEntry[] = [{index: 0, label: 'Klassen', types: ['Testat']}]
const rules: EvaluationRule[] = [{entryType: 'Testat', min: 1}]
const labwork = (id: string, rules: EvaluationRule[], entries = appointments): LabworkRules => ({
    id,
    label: `Praktikum ${id}`,
    rules,
    entries
})
const user = (lastname: string) => ({id: lastname, campusId: lastname, firstname: 'F', lastname})
const preview = (labwork: string, change: Partial<EvaluationPreview> = {}): EvaluationPreview => ({
    labwork,
    students: 9,
    passed: 4,
    met: [4],
    added: {passed: 2, failed: 3},
    improved: [user('Gewinn')],
    revoked: [user('Verlust')],
    explicit: 1,
    alreadyPassed: 5,
    ...change
})

afterEach(() => vi.restoreAllMocks())

function setup() {
    const close = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            {provide: MAT_DIALOG_DATA, useValue: {id: 'l', course: {id: 'c'}, semester: {id: 's'}}},
            {provide: MatDialogRef, useValue: {close}}
        ]
    })
    const fixture = TestBed.createComponent(EvaluateDialogComponent)
    TestBed.tick()
    const host: HTMLElement = fixture.nativeElement
    const clean = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim()
    const checkboxes = () => [...host.querySelectorAll<HTMLInputElement>('input[type=checkbox]')]
    const name = (checkbox: HTMLInputElement) => clean(checkbox.labels![0])
    return {
        close,
        http: TestBed.inject(HttpTestingController),
        stable: () => fixture.whenStable(),
        text: () => clean(host),
        /** Everyone whose result changes, below their labwork if there are several. */
        names: () => [...host.querySelectorAll('.names')].map(names => [...names.children].map(clean)),
        /** Every labwork to choose from, those that are fixed in brackets and the selected ones with a check mark. */
        labworks: () => checkboxes().map(c => `${c.checked ? '✓ ' : ''}${c.disabled ? `[${name(c)}]` : name(c)}`),
        select: async (labwork: string) => {
            checkboxes()
                .find(checkbox => name(checkbox) === labwork)!
                .click()
            await fixture.whenStable()
        },
        overwrite: async () => {
            host.querySelector<HTMLElement>('input[value=true]')!.click()
            await fixture.whenStable()
        },
        click: (name: string) => [...host.querySelectorAll('button')].find(button => clean(button) === name)!.click()
    }
}

it('names who loses the result only when overwriting and returns the shown rules', async () => {
    const {http, stable, text, names, labworks, overwrite, click, close} = setup()
    http.expectOne(rulesUrl).flush([labwork('k', []), labwork('l', rules)])
    const request = http.expectOne({method: 'POST', url: previewUrl})
    expect(request.request.body).toEqual({labworks: ['l'], rules})
    request.flush([preview('l')])
    await stable()
    expect(labworks()).toEqual([])
    expect(text()).toContain('Mindestens 1 Testat aus allen Terminen')
    expect(text()).toContain('Das trifft auf 4 von 9 Studierenden mit Notenheft zu.')
    expect(text()).toContain('Bestanden: bisher 5, nach der Auswertung 8')
    expect(text()).toContain('2 bestanden, 3 nicht bestanden')
    expect(names()).toEqual([['Gewinn, F (Gewinn)']])
    click('Auswerten')
    expect(close).toHaveBeenLastCalledWith({labworks: ['l'], rules, overwrite: false})

    await overwrite()
    expect(text()).toContain('Bestanden: bisher 5, nach der Auswertung 7')
    expect(text()).toContain('1 nicht mehr bestanden')
    expect(names()).toEqual([['Verlust, F (Verlust)'], ['Gewinn, F (Gewinn)']])
    click('Ergebnisse überschreiben')
    expect(close).toHaveBeenLastCalledWith({labworks: ['l'], rules, overwrite: true})
    http.verify()
})

it('evaluates labworks with the same rules together unless they are deselected', async () => {
    const {http, stable, text, names, labworks, select, overwrite, click, close} = setup()
    http.expectOne(rulesUrl).flush([
        labwork('k', [{entryType: 'Testat', min: 2}]),
        labwork('l', rules),
        labwork('m', rules),
        labwork('n', rules, []),
        labwork('o', rules, [{index: 0, label: 'Klassen', types: ['Bonus']}])
    ])
    const request = http.expectOne({method: 'POST', url: previewUrl})
    expect(request.request.body).toEqual({labworks: ['l', 'm'], rules})
    // The same student can take part in both labworks.
    request.flush([
        preview('l', {revoked: []}),
        preview('m', {students: 20, passed: 1, improved: [user('Gewinn'), user('Zugewinn')], alreadyPassed: 10})
    ])
    await stable()
    expect(labworks()).toEqual(['✓ [Praktikum l (dieses Praktikum)]', '✓ Praktikum m', '[Praktikum o]'])
    expect(text()).toContain('4 von 9 bestehen')
    expect(text()).toContain('1 von 20 besteht')
    expect(text()).toContain('In den Notenheften ist kein Testat vorgesehen.')
    expect(text()).toContain('Das trifft auf 5 von 29 Studierenden mit Notenheft zu.')
    expect(text()).toContain('Bestanden: bisher 15, nach der Auswertung 22')
    const improved = [
        ['Praktikum l', 'Gewinn, F (Gewinn)'],
        ['Praktikum m', 'Gewinn, F (Gewinn)', 'Zugewinn, F (Zugewinn)']
    ]
    expect(text()).toContain('3 jetzt bestanden')
    expect(names()).toEqual(improved)
    expect(text()).toContain('4 bestanden, 6 nicht bestanden')
    click('2 Praktika auswerten')
    expect(close).toHaveBeenLastCalledWith({labworks: ['l', 'm'], rules, overwrite: false})

    await overwrite()
    expect(text()).toContain('nach der Auswertung 21')
    expect(text()).toContain('1 nicht mehr bestanden')
    expect(names()).toEqual([['Praktikum m', 'Verlust, F (Verlust)'], ...improved])
    click('Ergebnisse von 2 Praktika überschreiben')
    expect(close).toHaveBeenLastCalledWith({labworks: ['l', 'm'], rules, overwrite: true})

    await select('Praktikum m')
    expect(text()).toContain('1 von 20 würde bestehen')
    expect(text()).toContain('Bestanden: bisher 5, nach der Auswertung 8')
    expect(names()).toEqual([['Gewinn, F (Gewinn)']])
    click('Ergebnisse überschreiben')
    expect(close).toHaveBeenLastCalledWith({labworks: ['l'], rules, overwrite: true})
    http.verify()
})

it('points out appointments with another name', async () => {
    const attended: EvaluationRule[] = [{entryType: 'Testat', min: 1, attendanceEntries: [1]}]
    const entries = (label: string): EvaluationEntry[] => [
        ...appointments,
        {index: 1, label, types: ['Anwesenheitspflichtig']}
    ]
    const {http, stable, text} = setup()
    http.expectOne(rulesUrl).flush([
        labwork('l', attended, entries('Pre-Test')),
        labwork('m', attended, entries('Post-Test'))
    ])
    http.expectOne(previewUrl).flush([preview('l'), preview('m')])
    await stable()
    expect(text()).toContain('wobei die Anwesenheit an Termin 2 (Pre-Test) als Testat zählt')
    expect(text()).toContain('Termin 2 heißt dort „Post-Test“ und hier „Pre-Test“.')
})

it.each<[string, LabworkRules]>([
    ['noch keine Bestehensregeln', labwork('l', [])],
    [
        'In den Notenheften ist an Termin 8 kein Testat vorgesehen.',
        labwork('l', [{entryType: 'Testat', min: 1, entries: [7]}])
    ]
])('leads to the rules if they are missing or do not fit the report cards: %s', async (reason, here) => {
    const {http, stable, text, click, close} = setup()
    http.expectOne(rulesUrl).flush([here, labwork('m', here.rules)])
    await stable()
    expect(text()).toContain(reason)
    click('Zu den Bestehensregeln')
    expect(close).toHaveBeenCalledExactlyOnceWith('editRules')
    http.verify()
})

it('cannot evaluate before there are report cards', async () => {
    const {http, stable, text} = setup()
    http.expectOne(rulesUrl).flush([labwork('l', rules, []), labwork('m', rules)])
    await stable()
    expect(text()).toContain('noch keine Notenhefte')
    expect(text()).not.toMatch(/Zu den Bestehensregeln|Erneut versuchen/)
    http.verify()
})

it('allows to retry when the preview is not available', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const {http, stable, text, click} = setup()
    http.expectOne(rulesUrl).flush({}, {status: 503, statusText: 'Service Unavailable'})
    await stable()
    expect(text()).toContain('Die Vorschau konnte nicht geladen werden.')
    click('Erneut versuchen')
    TestBed.tick()
    http.expectOne(rulesUrl).flush([labwork('l', rules)])
    http.expectOne(previewUrl).flush([preview('l')])
    await stable()
    expect(text()).toContain('Das trifft auf 4 von 9 Studierenden mit Notenheft zu.')
})
