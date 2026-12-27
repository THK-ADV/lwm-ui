import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {UserContext} from '../security/user-context'
import {LabworkService} from '../services/labwork.service'
import {ReportCardEvaluationComponent} from './report-card-evaluation.component'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

async function setup(manager: boolean) {
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            {provide: ActivatedRoute, useValue: {snapshot: {paramMap: convertToParamMap({cid: 'c', lid: 'l'})}}},
            {
                provide: LabworkService,
                useValue: {get: () => of({id: 'l', label: 'AP', course: {id: 'c'}, semester: {id: 's'}})}
            },
            {
                provide: UserContext,
                useValue: {canManageCourse: (id: string) => manager && id === 'c', currentUser: () => undefined}
            },
            {provide: MatDialog, useValue: {open: () => ({afterClosed: () => of('editRules')})}}
        ]
    })
    const http = TestBed.inject(HttpTestingController)
    const host: HTMLElement = TestBed.createComponent(ReportCardEvaluationComponent).nativeElement
    const stable = () => vi.advanceTimersByTimeAsync(0)
    await stable()
    http.expectOne('courses/c/labworks/l/reportCardEvaluations').flush([])
    await stable()
    const tabs = () => [...host.querySelectorAll<HTMLElement>('[role=tab]')]
    return {
        http,
        stable,
        tabs: () => tabs().map(tab => tab.textContent.trim()),
        click: async (name: string) => {
            const targets = [...tabs(), ...host.querySelectorAll<HTMLElement>('button')]
            targets.find(target => target.textContent.includes(name))!.click()
            await stable()
        },
        panel: () => host.querySelector('.mat-mdc-tab-body-active')!.textContent
    }
}

it('keeps the rules away from employees', async () => {
    const {tabs, http} = await setup(false)
    expect(tabs()).toEqual(['Ergebnisse'])
    http.verify()
})

it('leads managers to the rules and keeps unsaved ones while the results are shown', async () => {
    const {tabs, http, stable, click, panel} = await setup(true)
    expect(tabs()).toEqual(['Ergebnisse', 'Bestehensregeln'])
    http.verify()
    await click('Auswerten')
    expect(document.activeElement?.closest('[role=tab]')?.textContent).toContain('Bestehensregeln')
    http.expectOne('courses/c/evaluationRules?semester=s').flush([
        {id: 'l', label: 'AP', rules: [], entries: [{index: 0, label: 'Klassen', types: ['Testat']}]}
    ])
    await stable()
    await click('Regel hinzufügen')
    await click('Ergebnisse')
    expect(panel()).toContain('0 Studierende')
    await click('Bestehensregeln')
    expect(panel()).toContain('Ungespeicherte Änderungen')
    http.verify()
})
