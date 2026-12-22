import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {LabworkService} from '../../../services/labwork.service'
import {RulesTakeoverDialogComponent} from './rules-takeover-dialog.component'

it('shows what does not fit before taking over the rules of the labwork chosen last', async () => {
    const course = {id: 'c'}
    const labwork = (id: string, year: number) => ({
        id,
        course,
        label: id,
        semester: {id: `${year}`, abbreviation: `WS ${year}`, start: new Date(year, 9, 1)}
    })
    const [older, newer, target] = [labwork('older', 2024), labwork('newer', 2025), labwork('target', 2026)]
    const close = vi.fn()
    const appointments = [{index: 0, label: 'Einführung', types: ['Testat']}]
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            {provide: LabworkService, useValue: {getAll: () => of([older, target, newer])}},
            {provide: MAT_DIALOG_DATA, useValue: {labwork: target, appointments}},
            {provide: MatDialogRef, useValue: {close}}
        ]
    })
    const http = TestBed.inject(HttpTestingController)
    const fixture = TestBed.createComponent(RulesTakeoverDialogComponent)
    await fixture.whenStable()
    const host: HTMLElement = fixture.nativeElement
    const takeOver = [...host.querySelectorAll('button')].at(-1)!
    expect(fixture.componentInstance.labworks.value()).toEqual([newer, older])
    expect(takeOver.disabled).toBe(true)

    fixture.componentInstance.selected.set(newer as never)
    TestBed.tick()
    const outdated = http.expectOne('courses/c/evaluationRules?semester=2025')
    fixture.componentInstance.selected.set(older as never)
    TestBed.tick()
    expect(outdated.cancelled).toBe(true)
    const rules = [{entryType: 'Testat', min: 1, entries: [0, 4]}]
    const entries = [
        {index: 0, label: 'Klassen', types: ['Testat']},
        {index: 4, label: 'Abschluss', types: ['Testat']}
    ]
    http.expectOne('courses/c/evaluationRules?semester=2024').flush([
        {id: 'another', rules: [], entries},
        {id: 'older', rules, entries}
    ])
    await fixture.whenStable()
    expect(host.textContent).toContain('Mindestens 1 Testat aus den Terminen 1 und 5')
    expect(host.textContent).toContain('In den Notenheften ist an Termin 5 kein Testat vorgesehen.')
    expect(host.textContent).toContain('Termin 1 heißt dort „Klassen“ und hier „Einführung“.')
    takeOver.click()
    expect(close).toHaveBeenCalledExactlyOnceWith(rules)
})
