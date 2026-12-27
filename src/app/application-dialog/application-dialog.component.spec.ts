import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {defer, of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {UserService} from '../services/user.service'
import {ApplicationDialogComponent} from './application-dialog.component'

async function open(users: object, data: object) {
    const close = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: UserService, useValue: users},
            {provide: MatDialogRef, useValue: {close}},
            {provide: MAT_DIALOG_DATA, useValue: data}
        ]
    })
    const fixture = TestBed.createComponent(ApplicationDialogComponent)
    await fixture.whenStable()
    return {fixture, dialog: fixture.componentInstance, close}
}

const self = {mode: 'self', applicantId: 'me', labwork: {id: 'lab', degree: {id: 'd'}}}

it('shows the CampusID, checks reciprocity by CampusID and submits only the chosen UUID', async () => {
    const partner = {id: 'partner', campusId: 'amuster', systemId: 'legacy'}
    const buddy = vi.fn(() => of({message: 'Gegenseitig'}))
    const getBuddies = () => of([partner, {id: 'me', campusId: 'self'}, {id: 'old', campusId: '???'}])
    const {fixture, dialog, close} = await open({getBuddies, buddy}, self)
    const field = dialog.fields[0]
    expect(field.title).toContain('CampusID')
    expect(field.option.displayFn(partner)).toBe('amuster')
    const control = dialog.form.controls.friends1
    control.markAsDirty()
    control.setValue(partner)
    await fixture.whenStable()
    expect(buddy).toHaveBeenCalledExactlyOnceWith('lab', 'me', 'amuster')
    dialog.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: 'me', friends: ['partner']})
})

it('shares the buddy request and preserves both partner choices when editing', async () => {
    const friends = [
        {id: '1', campusId: 'alice'},
        {id: '2', campusId: 'bob'}
    ]
    const load = vi.fn(() => of(friends))
    const {dialog, close} = await open({getBuddies: () => defer(load)}, {...self, existing: {friends}})
    expect(load).toHaveBeenCalledOnce()
    dialog.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: 'me', friends: ['1', '2']})
})

it.each([true, false])('restricts student choices by degree unless admin=%s', async admin => {
    const student = {id: '1', campusId: 'alice', firstname: 'Alice', lastname: 'A'}
    const getAllRestricted = vi.fn(() => of([student]))
    const labwork = {id: 'lab', course: {id: 'c'}, degree: {id: 'd'}}
    const {dialog, close} = await open({getAllRestricted}, {mode: 'staff', admin, labwork})
    expect(getAllRestricted.mock.calls).toEqual([['c', {status: ['student'], ...(admin ? {} : {degree: 'd'})}]])
    dialog.onSubmit()
    expect(close).not.toHaveBeenCalled()
    dialog.form.controls.applicant.setValue(student)
    dialog.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: '1', friends: []})
})

async function openWithSavedPartners() {
    const options = new Subject<{id: string; campusId: string}[]>()
    const existing = {friends: [{id: '1'}, {id: '2'}]}
    return {options, ...(await open({getBuddies: () => options}, {...self, existing}))}
}

it.each(['pending', 'failed'])('keeps saved partners while their options are %s', async state => {
    const {options, dialog, close} = await openWithSavedPartners()
    if (state === 'failed') options.error(new Error('offline'))
    dialog.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: 'me', friends: ['1', '2']})
})

it('requires an explicit change of a saved partner who is no longer available', async () => {
    const {options, fixture, dialog, close} = await openWithSavedPartners()
    options.next([{id: '1', campusId: 'one'}])
    dialog.onSubmit()
    expect(close).not.toHaveBeenCalled()
    expect(dialog.form.controls.friends2.invalid).toBe(true)
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain('nicht mehr verfügbar')
    dialog.form.controls.friends2.setValue('')
    dialog.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: 'me', friends: ['1']})
})

it('does not restore a saved partner who was cleared before the options arrived', async () => {
    const {options, fixture, dialog, close} = await openWithSavedPartners()
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input')
    input.value = ''
    input.dispatchEvent(new Event('input'))
    options.next([{id: '1', campusId: 'one'}])
    dialog.form.controls.friends2.setValue({id: '3', campusId: 'three'})
    dialog.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: 'me', friends: ['3']})
})
