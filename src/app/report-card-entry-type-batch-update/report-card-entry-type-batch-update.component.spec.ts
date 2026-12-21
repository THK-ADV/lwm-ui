import {MatDialog} from '@angular/material/dialog'
import {TestBed} from '@angular/core/testing'
import {ActivatedRoute} from '@angular/router'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {UserContext} from '../security/user-context'
import {AlertService} from '../services/alert.service'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {LabworkService} from '../services/labwork.service'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {ReportCardEntryTypeService} from '../services/report-card-entry-type.service'
import {ReportCardEntryTypeBatchUpdateComponent} from './report-card-entry-type-batch-update.component'

function setup() {
    const open = vi.fn()
    const reportError = vi.fn()
    const updateMany = vi.fn(() => of(1))
    const params = {course: 'c', labwork: 'l'}
    const students = [
        {id: 'me', campusId: 'aa'},
        {id: 'other', campusId: 'bb'}
    ]
    TestBed.configureTestingModule({
        providers: [
            {provide: MatDialog, useValue: {open}},
            {provide: UserContext, useValue: {currentUser: () => students[0]}},
            {provide: ActivatedRoute, useValue: {snapshot: {data: {params}}}},
            {provide: LabworkService, useValue: {get: () => of(null)}},
            {provide: AssignmentEntriesService, useValue: {getAll: () => of([])}},
            {provide: ReportCardEntryService, useValue: {students: () => of(students)}},
            {provide: ReportCardEntryTypeService, useValue: {updateMany}},
            {provide: AlertService, useValue: {reportError, reportSuccess: vi.fn()}}
        ]
    })
    const editor = TestBed.createComponent(ReportCardEntryTypeBatchUpdateComponent).componentInstance
    editor.assignmentEntryFc.setValue({id: 'a'})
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
