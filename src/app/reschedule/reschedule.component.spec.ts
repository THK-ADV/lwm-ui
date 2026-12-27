import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {Observable, of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {Time} from '../models/time.model'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {RescheduleService} from '../services/reschedule.service'
import {RoomService} from '../services/room.service'
import {RescheduleComponent} from './reschedule.component'

const room = {id: 'room', label: 'Raum', capacity: 10, description: ''}
const date = new Date(2099, 1, 15)
const candidate = {date, room, members: 3, start: Time.fromTimeString('08:15'), end: Time.fromTimeString('09:30')}

function setup() {
    const create = vi.fn<() => Observable<object>>(() => of({}))
    const dialogRef = {close: vi.fn(), disableClose: false}
    TestBed.configureTestingModule({
        providers: [
            {provide: MAT_DIALOG_DATA, useValue: {id: 'entry', student: {}, labwork: {course: 'c', semester: 's'}}},
            {provide: MatDialogRef, useValue: dialogRef},
            {provide: RescheduleService, useValue: {create}},
            {
                provide: ReportCardEntryService,
                useValue: {
                    rescheduleCandidates: () =>
                        of([
                            candidate,
                            {...candidate, date: new Date(2100, 1, 15)},
                            {...candidate, date: new Date(2000, 1, 15)}
                        ])
                }
            },
            {provide: RoomService, useValue: {getAll: () => of([room])}}
        ]
    })
    const fixture = TestBed.createComponent(RescheduleComponent)
    const dialog = fixture.componentInstance
    dialog.form.setValue({date, reason: 'Krankheit'})
    return {fixture, dialog, dialogRef, create}
}

it('offers only future slots on the same calendar day and requires a selection', () => {
    const {dialog, create} = setup()
    expect(dialog.slots()).toEqual([candidate])
    expect(dialog.dateCSSClass(new Date(2000, 1, 15))).toBe('')
    dialog.selectMode('pick')
    dialog.onSubmit()
    expect(create).not.toHaveBeenCalled()
    dialog.slot.setValue(candidate)
    dialog.onSubmit()
    expect(create).toHaveBeenCalledWith('c', {
        date: '2099-02-15',
        reason: 'Krankheit',
        reportCardEntry: 'entry',
        room: 'room',
        start: '08:15:00',
        end: '09:30:00'
    })
})

it('discards the previous selection and rejects incomplete custom slots', () => {
    const {dialog, create} = setup()
    dialog.selectMode('pick')
    dialog.slot.setValue(candidate)
    dialog.selectMode('custom')
    expect(dialog.slot.value).toBeNull()
    dialog.custom.patchValue({room, start: '11:00'})
    dialog.onSubmit()
    expect(create).not.toHaveBeenCalled()
    dialog.custom.patchValue({end: '12:00'})
    dialog.onSubmit()
    expect(create).toHaveBeenCalledWith('c', expect.objectContaining({start: '11:00:00', end: '12:00:00'}))
})

it.each(['11:00', '10:00'])('rejects a custom slot from 11:00 to %s', async end => {
    const {fixture, dialog, create} = setup()
    const message = 'Das Ende muss nach dem Start liegen.'
    dialog.selectMode('custom')
    dialog.custom.setValue({room, start: '11:00', end})
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain(message)
    dialog.onSubmit()
    expect(create).not.toHaveBeenCalled()
    dialog.custom.patchValue({end: '11:01'})
    fixture.changeDetectorRef.markForCheck()
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).not.toContain(message)
})

it('allows a new appointment on a day without available slots', async () => {
    const {fixture, dialog, create} = setup()
    const submit = fixture.nativeElement.querySelector('button[type=submit]')
    await fixture.whenStable()
    expect(submit.disabled).toBe(true)
    dialog.form.controls.date.setValue(new Date(2099, 1, 16))
    dialog.custom.setValue({room, start: '11:00', end: '12:00'})
    await fixture.whenStable()
    expect(submit.disabled).toBe(false)
    submit.click()
    expect(create).toHaveBeenCalledWith('c', expect.objectContaining({date: '2099-02-16', start: '11:00:00'}))
})

it('names a missing slot and sends a reschedule only once', async () => {
    const {fixture, dialog, dialogRef, create} = setup()
    const root: HTMLElement = fixture.nativeElement
    const submit = async () => {
        root.querySelector('form')!.dispatchEvent(new Event('submit', {cancelable: true}))
        await fixture.whenStable()
    }
    dialog.selectMode('pick')
    await fixture.whenStable()
    expect(root.textContent).not.toContain('Termin muss ausgewählt werden')
    await submit()
    expect(root.textContent).toContain('Termin muss ausgewählt werden')

    const failed = new Subject<object>()
    create.mockReturnValueOnce(failed)
    dialog.slot.setValue(candidate)
    await submit()
    await submit()
    expect(create).toHaveBeenCalledOnce()
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('mat-dialog-actions button')]
    expect(buttons.map(button => button.disabled)).toEqual([true, true])
    expect(dialogRef.disableClose).toBe(true)
    failed.error(new Error('offline'))
    await fixture.whenStable()
    expect(buttons.map(button => button.disabled)).toEqual([false, false])
    expect(dialogRef.disableClose).toBe(false)
    await submit()
    expect(create).toHaveBeenCalledTimes(2)
})

it('marks only days with an available slot in the calendar', () => {
    const {dialog} = setup()
    expect(dialog.dateCSSClass(date)).toBe('reschedule-available')
    expect(dialog.dateCSSClass(new Date(2099, 1, 16))).toBe('')
})
