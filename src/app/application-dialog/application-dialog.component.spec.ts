import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {defer, of} from 'rxjs'
import {vi} from 'vitest'
import {UserService} from '../services/user.service'
import {ApplicationDialogComponent} from './application-dialog.component'

it('shares the buddy request and preserves both partner choices when editing', async () => {
    const friends = [
        {id: '1', systemId: 'alice'},
        {id: '2', systemId: 'bob'}
    ]
    const load = vi.fn(() => of(friends))
    const close = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: UserService, useValue: {getBuddies: () => defer(load)}},
            {provide: MatDialogRef, useValue: {close}},
            {
                provide: MAT_DIALOG_DATA,
                useValue: {
                    mode: 'self',
                    labwork: {id: 'lab', degree: {id: 'degree'}},
                    existing: {friends},
                    applicantId: 'student'
                }
            }
        ]
    })
    const fixture = TestBed.createComponent(ApplicationDialogComponent)
    await fixture.whenStable()
    expect(load).toHaveBeenCalledOnce()
    fixture.componentInstance.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: 'student', friends: ['1', '2']})
})

it.each([true, false])('restricts student choices by degree unless admin=%s', async admin => {
    const student = {id: '1', systemId: 'alice', firstname: 'Alice', lastname: 'A'}
    const getAllRestricted = vi.fn(() => of([student]))
    const close = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: UserService, useValue: {getAllRestricted}},
            {provide: MatDialogRef, useValue: {close}},
            {
                provide: MAT_DIALOG_DATA,
                useValue: {mode: 'staff', admin, labwork: {id: 'lab', course: {id: 'c'}, degree: {id: 'd'}}}
            }
        ]
    })
    const fixture = TestBed.createComponent(ApplicationDialogComponent)
    await fixture.whenStable()
    expect(getAllRestricted.mock.calls).toEqual([['c', {status: ['student'], ...(admin ? {} : {degree: 'd'})}]])
    const dialog = fixture.componentInstance
    dialog.onSubmit()
    expect(close).not.toHaveBeenCalled()
    dialog.form.controls.applicant.setValue(student)
    dialog.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: '1', friends: []})
})
