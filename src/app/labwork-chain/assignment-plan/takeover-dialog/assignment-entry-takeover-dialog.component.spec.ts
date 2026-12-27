import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {AssignmentEntriesService} from '../../../services/assignment-entries.service'
import {LabworkService} from '../../../services/labwork.service'
import {AssignmentEntryTakeoverDialogComponent} from './assignment-entry-takeover-dialog.component'

it('tells a failure from an empty plan and offers to load again', async () => {
    const labwork = (id: string) => ({id, label: id, course: {id: 'c'}, semester: {id: 's'}})
    const failure = throwError(() => new Error('offline'))
    const getLabworks = vi
        .fn()
        .mockReturnValueOnce(failure)
        .mockReturnValue(of([labwork('own'), labwork('source')]))
    const getEntries = vi
        .fn()
        .mockReturnValueOnce(failure)
        .mockReturnValue(of([{index: 0, label: 'Sorting'}]))
    TestBed.configureTestingModule({
        providers: [
            {provide: MAT_DIALOG_DATA, useValue: labwork('own')},
            {provide: MatDialogRef, useValue: {}},
            {provide: LabworkService, useValue: {getAll: getLabworks}},
            {provide: AssignmentEntriesService, useValue: {getAll: getEntries}}
        ]
    })
    const fixture = TestBed.createComponent(AssignmentEntryTakeoverDialogComponent)
    await fixture.whenStable()
    const root: HTMLElement = fixture.nativeElement
    const button = (text: string) => [...root.querySelectorAll('button')].find(b => b.textContent.includes(text))!
    button('Praktika erneut laden').click()
    await fixture.whenStable()
    expect(fixture.componentInstance.labworks.value()).toEqual([labwork('source')])

    fixture.componentInstance.selected.set(fixture.componentInstance.labworks.value()![0])
    await fixture.whenStable()
    expect(root.textContent).not.toContain('Keine Einträge vorhanden')
    expect(button('Übernehmen').disabled).toBe(true)
    button('Einträge erneut laden').click()
    await fixture.whenStable()
    expect(root.textContent).toContain('Sorting')
    expect(button('Übernehmen').disabled).toBe(false)
})
