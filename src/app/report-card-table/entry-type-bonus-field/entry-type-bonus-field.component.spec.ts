import {TestBed} from '@angular/core/testing'
import {of, Subject, throwError} from 'rxjs'
import {vi} from 'vitest'
import {ReportCardEntryType} from '../../models/report-card-entry.model'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {EntryTypeBonusFieldComponent} from './entry-type-bonus-field.component'

it('keeps bonus writes ordered and allows retrying after an error', async () => {
    const bonus: ReportCardEntryType = {entryType: 'Bonus', int: 1, id: 'bonus'}
    const first = new Subject<ReportCardEntryType>()
    const update = vi
        .fn<ReportCardEntryTypeService['update']>()
        .mockReturnValueOnce(first)
        .mockReturnValueOnce(throwError(() => new Error('timeout')))
        .mockReturnValueOnce(of({...bonus, int: 23}))
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(EntryTypeBonusFieldComponent)
    const entry = {labwork: {course: 'c'}, entryTypes: [bonus]}
    fixture.componentRef.setInput('entry', entry)
    fixture.componentRef.setInput('attr', 'Bonus')
    fixture.componentRef.setInput('canApprove', true)
    await fixture.whenStable()
    const control = fixture.componentInstance.fc!
    control.setValue(2)
    control.setValue(23)
    expect(update).toHaveBeenCalledTimes(1)
    first.next({...bonus, int: 2})
    first.complete()
    expect(control.value).toBe(2)
    control.setValue(23)
    expect(entry.entryTypes[0].int).toBe(23)
    expect(update.mock.calls.map(([, , body]) => body.int)).toEqual([2, 23, 23])
})

it('keeps a repeated bonus pending when the first write of that value fails', async () => {
    const bonus: ReportCardEntryType = {entryType: 'Bonus', int: 1, id: 'bonus'}
    const first = new Subject<ReportCardEntryType>()
    const last = new Subject<ReportCardEntryType>()
    const update = vi
        .fn<ReportCardEntryTypeService['update']>()
        .mockReturnValueOnce(first)
        .mockReturnValueOnce(of({...bonus, int: 23}))
        .mockReturnValueOnce(last)
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(EntryTypeBonusFieldComponent)
    const entry = {labwork: {course: 'c'}, entryTypes: [bonus]}
    fixture.componentRef.setInput('entry', entry)
    fixture.componentRef.setInput('attr', 'Bonus')
    fixture.componentRef.setInput('canApprove', true)
    await fixture.whenStable()
    const control = fixture.componentInstance.fc!
    control.setValue(2)
    control.setValue(23)
    control.setValue(2)
    first.error(new Error('offline'))
    expect(control.value).toBe(2)
    expect(entry.entryTypes[0].int).toBe(23)
    last.error(new Error('offline'))
    expect(control.value).toBe(23)
    expect(update.mock.calls.map(([, , body]) => body.int)).toEqual([2, 23, 2])
})

it('reacts to revoked and restored permissions without writing a bonus', async () => {
    const update = vi.fn()
    TestBed.configureTestingModule({providers: [{provide: ReportCardEntryTypeService, useValue: {update}}]})
    const fixture = TestBed.createComponent(EntryTypeBonusFieldComponent)
    fixture.componentRef.setInput('entry', {
        labwork: {course: 'c'},
        entryTypes: [{entryType: 'Bonus', int: 1, id: 'b'}]
    })
    fixture.componentRef.setInput('attr', 'Bonus')
    for (const canApprove of [true, false, true]) {
        fixture.componentRef.setInput('canApprove', canApprove)
        await fixture.whenStable()
        expect(fixture.nativeElement.querySelector('input').disabled).toBe(!canApprove)
    }
    expect(update).not.toHaveBeenCalled()
})
