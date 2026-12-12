import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {of} from 'rxjs'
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
    const create = vi.fn(() => of({}))
    TestBed.configureTestingModule({providers: [
        {provide: MAT_DIALOG_DATA, useValue: {id: 'entry', student: {}, labwork: {course: 'c', semester: 's'}}},
        {provide: MatDialogRef, useValue: {close: vi.fn()}},
        {provide: RescheduleService, useValue: {create}},
        {provide: ReportCardEntryService, useValue: {rescheduleCandidates: () => of([
            candidate, {...candidate, date: new Date(2100, 1, 15)}, {...candidate, date: new Date(2000, 1, 15)}
        ])}},
        {provide: RoomService, useValue: {getAll: () => of([room])}}
    ]})
    const dialog = TestBed.createComponent(RescheduleComponent).componentInstance
    dialog.form.setValue({date, reason: 'Krankheit'})
    return {dialog, create}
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
        date: '2099-02-15', reason: 'Krankheit', reportCardEntry: 'entry', room: 'room', start: '08:15:00', end: '09:30:00'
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
