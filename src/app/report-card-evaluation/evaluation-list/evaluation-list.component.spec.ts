import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {EvaluationResultJSON, EvaluationRule} from '../../models/report-card-evaluation'
import {UserContext} from '../../security/user-context'
import {AlertService} from '../../services/alert.service'
import {EvaluationDecision} from '../evaluate-dialog/evaluate-dialog.component'
import {EvaluationListComponent} from './evaluation-list.component'

const url = 'courses/c/labworks/l/reportCardEvaluations'
const result = (id: string, passed: boolean | null, explicit = false): EvaluationResultJSON => ({
    student: {id, campusId: `${id}1`, firstname: 'F', lastname: id},
    passed,
    explicit,
    lastModified: passed === null ? null : '2026-12-22T15:11'
})
const results = [result('anna', true), result('ben', false), result('me', null), result('zoe', true, true)]

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
})

async function setup({hasPermission = true, decision}: {hasPermission?: boolean; decision?: EvaluationDecision} = {}) {
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            {provide: UserContext, useValue: {currentUser: () => ({id: 'me'})}},
            {provide: MatDialog, useValue: {open: () => ({afterClosed: () => of(decision)})}}
        ]
    })
    const http = TestBed.inject(HttpTestingController)
    const fixture = TestBed.createComponent(EvaluationListComponent)
    fixture.componentRef.setInput('labwork', {
        id: 'l',
        label: 'AP',
        course: {id: 'c'},
        semester: {abbreviation: 'WS 26'}
    })
    fixture.componentRef.setInput('hasPermission', hasPermission)
    const stable = () => vi.advanceTimersByTimeAsync(0)
    await stable()
    const host: HTMLElement = fixture.nativeElement
    const rows = () => [...host.querySelectorAll<HTMLElement>('tr.mat-mdc-row')]
    const row = (name: string) => rows().find(r => r.textContent.includes(name))!
    const click = async (name: string, root: ParentNode = document) => {
        const buttons = [...root.querySelectorAll<HTMLElement>('button')]
        buttons.find(button => button.textContent.includes(name))!.click()
        await stable()
    }
    return {
        list: fixture.componentInstance,
        initial: http.expectOne({method: 'GET', url}),
        http,
        stable,
        click,
        row,
        names: () => rows().map(r => r.querySelector('.lwm-card-title')!.textContent),
        counts: () => [...host.querySelectorAll('mat-chip-option')].map(chip => chip.textContent.trim()),
        text: () => host.textContent,
        change: async (name: string, change: string) => {
            await click('Ergebnis ändern', row(name))
            await click(change)
        }
    }
}

it('filters by result and text on the client and keeps the counts of all students', async () => {
    const {initial, http, stable, click, names, counts, list} = await setup()
    initial.flush(results)
    await stable()
    expect(names()).toEqual(['anna', 'ben', 'me', 'zoe'])
    expect(counts()).toEqual(['Bestanden: 2', 'Nicht bestanden: 1', 'Noch kein Ergebnis: 1'])
    await click('Bestanden: 2')
    expect(names()).toEqual(['anna', 'zoe'])
    list.filter(list.status(), ' Manuell ')
    await stable()
    expect(names()).toEqual(['zoe'])
    await click('Bestanden: 2')
    list.filter(list.status(), 'noch kein')
    await stable()
    expect(names()).toEqual(['me'])
    expect(counts()).toEqual(['Bestanden: 2', 'Nicht bestanden: 1', 'Noch kein Ergebnis: 1'])
    http.verify()
})

it('lets managers decide by hand, but not on their own result', async () => {
    const {initial, stable, row, click} = await setup()
    initial.flush(results)
    await stable()
    const actions = async (name: string) => {
        await click('Ergebnis ändern', row(name))
        const labels = [...document.querySelectorAll('.mat-mdc-menu-item-text')].map(item => item.textContent.trim())
        document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click()
        await vi.advanceTimersByTimeAsync(500)
        return labels
    }
    expect(await actions('anna')).toEqual(['Als bestanden werten', 'Als nicht bestanden werten'])
    expect(await actions('zoe')).toEqual(['Als nicht bestanden werten', 'Manuelle Entscheidung zurücknehmen'])
    expect(row('me').querySelector('button')).toBeNull()
})

it('shows results without any action to employees', async () => {
    const {initial, stable, text, row} = await setup({hasPermission: false})
    initial.flush(results)
    await stable()
    expect(row('zoe').textContent).toContain('manuell entschieden')
    expect(row('anna').querySelector('button')).toBeNull()
    expect(text()).not.toMatch(/Auswerten|Herunterladen|Ergebnis ändern/)
})

it.each([
    [false, ['l'], '1 Praktikum ausgewertet: 3 von 4 bestanden.'],
    [true, ['l', 'm'], '2 Praktika ausgewertet: 3 von 4 bestanden.']
])('evaluates by the confirmed rules, overwrite: %s, labworks: %s', async (overwrite, labworks, message) => {
    const rules: EvaluationRule[] = [{entryType: 'Testat', min: 1}]
    const {initial, http, stable, click, counts} = await setup({decision: {labworks, rules, overwrite}})
    const reportSuccess = vi.spyOn(TestBed.inject(AlertService), 'reportSuccess')
    await click('Auswerten')
    const evaluation = http.expectOne({
        method: 'POST',
        url: `courses/c/reportCardEvaluations?overwrite=${overwrite}`
    })
    expect(evaluation.request.body).toEqual({labworks, rules})
    evaluation.flush({passed: 3, failed: 1})
    expect(reportSuccess).toHaveBeenCalledExactlyOnceWith(message)
    http.expectOne({method: 'GET', url}).flush([result('anna', true)])
    await stable()
    expect(initial.cancelled).toBe(true)
    expect(counts()).toEqual(['Bestanden: 1', 'Nicht bestanden: 0', 'Noch kein Ergebnis: 0'])
})

it('does not go on showing the former results if the new ones are not available', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const rules: EvaluationRule[] = [{entryType: 'Testat', min: 1}]
    const {initial, http, stable, click, counts, text} = await setup({
        decision: {labworks: ['l'], rules, overwrite: false}
    })
    initial.flush([result('anna', null)])
    await stable()
    await click('Auswerten')
    http.expectOne({method: 'POST'}).flush({passed: 1, failed: 0})
    for (let attempt = 0; attempt < 2; attempt++) {
        http.expectOne({method: 'GET', url}).flush({}, {status: 503, statusText: 'Service Unavailable'})
        await stable()
    }
    expect(text()).not.toContain('Noch kein Ergebnis')
    await click('Ergebnisse erneut laden')
    http.expectOne({method: 'GET', url}).flush([result('anna', true)])
    await stable()
    expect(counts()).toEqual(['Bestanden: 1', 'Nicht bestanden: 0', 'Noch kein Ergebnis: 0'])
})

it('leads to the rules instead of evaluating without any', async () => {
    const {list, http, click, initial} = await setup({decision: 'editRules'})
    initial.flush(results)
    const editRules = vi.fn()
    list.editRules.subscribe(editRules)
    await click('Auswerten')
    expect(editRules).toHaveBeenCalledOnce()
    http.verify()
})

it('carries out changes one after the other, even after a failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const {initial, http, stable, change, row} = await setup()
    initial.flush(results)
    await stable()
    await change('anna', 'Als nicht bestanden werten')
    await change('ben', 'Als bestanden werten')
    await change('zoe', 'Manuelle Entscheidung zurücknehmen')
    const first = http.expectOne({method: 'PUT', url: `${url}/anna`})
    expect(first.request.body).toEqual({passed: false})
    http.verify()
    first.flush({}, {status: 503, statusText: 'Service Unavailable'})
    const second = http.expectOne({method: 'PUT', url: `${url}/ben`})
    expect(second.request.body).toEqual({passed: true})
    second.flush([result('anna', true), result('ben', true, true), result('zoe', true, true)])
    http.expectOne({method: 'DELETE', url: `${url}/zoe`}).flush([
        result('anna', true),
        result('ben', true, true),
        result('zoe', null)
    ])
    await stable()
    expect(row('ben').textContent).toContain('manuell entschieden')
    expect(row('zoe').textContent).toContain('Noch kein Ergebnis')
})

it('does not offer the sheet for the examination office before someone passed', async () => {
    const {initial, stable, click} = await setup()
    await click('Herunterladen')
    const sheet = [...document.querySelectorAll('button')].find(button => button.textContent.includes('PSSO'))!
    expect(sheet.disabled).toBe(false)
    initial.flush([result('ben', false), result('me', null)])
    await stable()
    expect(sheet.disabled).toBe(true)
    expect(sheet.textContent).toContain('Noch hat niemand bestanden')
})

it('downloads the report cards as CSV', async () => {
    URL.createObjectURL = () => 'blob:csv'
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const {http, click, initial} = await setup()
    initial.flush(results)
    await click('Herunterladen')
    await click('Notenhefte als CSV')
    http.expectOne('courses/c/labworks/l/reportCardEntries/csv').flush(new Blob(['a;b']))
    expect(download.mock.contexts).toEqual([expect.objectContaining({download: 'Notenhefte_AP_WS 26.csv'})])
})
