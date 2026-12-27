import {MatDialog} from '@angular/material/dialog'
import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {BehaviorSubject, of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {UserContext} from '../security/user-context'
import {AlertService} from '../services/alert.service'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {LabworkService} from '../services/labwork.service'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ReportCardEntryTypeService} from '../services/report-card-entry-type.service'
import {ReportCardEntryTypeBatchUpdateComponent} from './report-card-entry-type-batch-update.component'

const paramMap = of(convertToParamMap({cid: 'c', lid: 'l'}))

function setup() {
    const open = vi.fn()
    const reportError = vi.fn()
    const updateMany = vi.fn(() => of(1))
    const students = [
        {id: 'me', campusId: 'aa'},
        {id: 'other', campusId: 'bb'}
    ]
    TestBed.configureTestingModule({
        providers: [
            {provide: MatDialog, useValue: {open}},
            {provide: UserContext, useValue: {currentUser: () => students[0]}},
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: LabworkService, useValue: {get: () => of(null)}},
            {provide: AssignmentEntriesService, useValue: {getAll: () => of([])}},
            {provide: ReportCardEntryService, useValue: {students: () => of(students)}},
            {provide: ReportCardEntryTypeService, useValue: {updateMany}},
            {provide: AlertService, useValue: {reportError, reportSuccess: vi.fn()}}
        ]
    })
    const editor = TestBed.createComponent(ReportCardEntryTypeBatchUpdateComponent).componentInstance
    editor.assignmentEntryFc.setValue({id: 'a', index: 0, label: 'A', types: [], duration: 1})
    editor.entryTypeFc.setValue({entryType: 'Bonus'})
    editor.entryTypeValueFc.setValue(3)
    return {editor, students, open, reportError, updateMany}
}

it.each(['bb,AA', 'bb, AA'])('rejects a mixed batch containing the grader (%s)', input => {
    const {editor, students, open, reportError, updateMany} = setup()
    editor.studentsFc.setValue(input)
    editor.onSubmit(students)
    expect(reportError).toHaveBeenCalledWith(
        expect.objectContaining({message: expect.stringContaining('Selbstbewertung')})
    )
    expect(open).not.toHaveBeenCalled()
    expect(updateMany).not.toHaveBeenCalled()
    editor.studentsFc.setValue(' BB ')
    editor.onSubmit(students)
    expect(updateMany).toHaveBeenCalledWith('c', 'l', ['other'], 'a', 'Bonus', 3)
})

it('does not grade a placeholder or award twice for repeated CampusIDs', () => {
    const {editor, students, open, updateMany} = setup()
    editor.studentsFc.setValue('???')
    editor.onSubmit([...students, {id: 'unlinked', campusId: '???'}])
    expect(open).toHaveBeenCalledOnce()
    expect(updateMany).not.toHaveBeenCalled()
    editor.studentsFc.setValue('BB, bb')
    editor.onSubmit(students)
    expect(updateMany).toHaveBeenCalledExactlyOnceWith('c', 'l', ['other'], 'a', 'Bonus', 3)
})

it('rejects ambiguous CampusIDs regardless of participant order', () => {
    const {editor, students, open, reportError, updateMany} = setup()
    const participants = [...students, {id: 'duplicate', campusId: 'BB'}, {id: 'third', campusId: 'cc'}]
    editor.studentsFc.setValue('cc, bb')
    editor.onSubmit(participants)
    editor.onSubmit([...participants].reverse())
    expect(reportError).toHaveBeenCalledTimes(2)
    expect(reportError).toHaveBeenCalledWith(
        expect.objectContaining({message: expect.stringContaining('nicht eindeutig')})
    )
    expect(open).not.toHaveBeenCalled()
    expect(updateMany).not.toHaveBeenCalled()
})

it('requires the type and the value again after the assignment or the type changed', async () => {
    const entries = [
        {id: 'a', index: 0, label: 'A', duration: 1, types: [{entryType: 'Testat'}, {entryType: 'Bonus'}]},
        {id: 'b', index: 1, label: 'B', duration: 1, types: [{entryType: 'Bonus'}]}
    ]
    const updateMany = vi.fn(() => of(1))
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {currentUser: () => ({id: 'me'})}},
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: LabworkService, useValue: {get: () => of({label: 'L', semester: {abbreviation: 'WS'}})}},
            {provide: AssignmentEntriesService, useValue: {getAll: () => of(entries)}},
            {provide: ReportCardEntryService, useValue: {students: () => of([{id: 'other', campusId: 'bb'}])}},
            {provide: ReportCardEntryTypeService, useValue: {updateMany}}
        ]
    })
    const fixture = TestBed.createComponent(ReportCardEntryTypeBatchUpdateComponent)
    await fixture.whenStable()
    const root: HTMLElement = fixture.nativeElement
    const pick = async (select: number, text: string) => {
        root.querySelectorAll<HTMLElement>('.mat-mdc-select-trigger')[select].click()
        await fixture.whenStable()
        const options = [...document.querySelectorAll<HTMLElement>('mat-option')]
        options.find(option => option.textContent.trim() === text)!.click()
        await fixture.whenStable()
    }
    const enter = async (field: HTMLInputElement | HTMLTextAreaElement, value: string) => {
        field.value = value
        field.dispatchEvent(new Event('input'))
        await fixture.whenStable()
    }
    const button = root.querySelector<HTMLButtonElement>('form > button')!
    await enter(root.querySelector('textarea')!, 'bb')

    await pick(0, 'A')
    await pick(1, 'Testat')
    await pick(2, 'nicht bestanden')
    expect(button.disabled).toBe(false)
    await pick(1, 'Bonus')
    expect(button.disabled).toBe(true)
    await pick(1, 'Testat')
    await pick(2, 'Bestanden')
    await pick(0, 'B')
    expect(button.disabled).toBe(true)
    await pick(1, 'Bonus')
    expect(button.disabled).toBe(true)
    await enter(root.querySelector('input')!, '3')
    button.click()
    expect(updateMany).toHaveBeenCalledExactlyOnceWith('c', 'l', ['other'], 'b', 'Bonus', 3)

    updateMany.mockClear()
    await pick(0, 'A')
    await pick(1, 'Testat')
    await pick(2, 'nicht bestanden')
    button.click()
    await pick(2, 'Bestanden')
    button.click()
    expect(updateMany.mock.calls).toEqual([
        ['c', 'l', ['other'], 'a', 'Testat', false],
        ['c', 'l', ['other'], 'a', 'Testat', true]
    ])
})

it('saves one batch at a time and allows another afterwards, even if a question was cancelled', () => {
    const {editor, students, open, updateMany} = setup()
    const request = new Subject<number>()
    updateMany.mockReturnValueOnce(request)
    editor.studentsFc.setValue('bb')
    editor.onSubmit(students)
    editor.onSubmit(students)
    expect(updateMany).toHaveBeenCalledOnce()
    expect(editor.saving()).toBe(true)

    request.complete()
    const answer = new Subject<undefined>()
    open.mockReturnValue({afterClosed: () => answer})
    editor.studentsFc.setValue('bb, unknown')
    editor.onSubmit(students)
    answer.next(undefined)
    answer.complete()
    expect(updateMany).toHaveBeenCalledOnce()

    editor.studentsFc.setValue('bb')
    editor.onSubmit(students)
    expect(updateMany).toHaveBeenCalledTimes(2)
})

it('starts over when the browser history leads to another labwork', async () => {
    const params = (lid: string) => convertToParamMap({cid: 'c', lid})
    const paramMap = new BehaviorSubject(params('l1'))
    const updateMany = vi.fn(() => of(1))
    const students = [{id: 'other', campusId: 'bb'}]
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {currentUser: () => ({id: 'me'})}},
            {provide: ActivatedRoute, useValue: {paramMap}},
            {
                provide: LabworkService,
                useValue: {get: (_: string, id: string) => of({label: id, semester: {abbreviation: 'WS'}})}
            },
            {provide: AssignmentEntriesService, useValue: {getAll: () => of([])}},
            {provide: ReportCardEntryService, useValue: {students: () => of(students)}},
            {provide: ReportCardEntryTypeService, useValue: {updateMany}}
        ]
    })
    const fixture = TestBed.createComponent(ReportCardEntryTypeBatchUpdateComponent)
    const editor = fixture.componentInstance
    const fill = () =>
        editor.formGroup.setValue({
            assignment: {id: 'a', index: 0, label: 'A', types: [], duration: 1},
            entryType: {entryType: 'Bonus'},
            entryTypeValue: 3,
            students: 'bb'
        })
    fill()
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain('Abnahmen vergeben in l1')

    paramMap.next(params('l2'))
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain('Abnahmen vergeben in l2')
    expect(editor.formGroup.getRawValue()).toEqual({
        assignment: null,
        entryType: null,
        entryTypeValue: null,
        students: ''
    })
    fill()
    editor.onSubmit(students)
    expect(updateMany).toHaveBeenCalledExactlyOnceWith('c', 'l2', ['other'], 'a', 'Bonus', 3)
})
