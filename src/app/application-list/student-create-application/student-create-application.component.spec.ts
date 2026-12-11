import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {defer, of} from 'rxjs'
import {vi} from 'vitest'
import {UserService} from '../../services/user.service'
import {StudentCreateApplicationComponent} from './student-create-application.component'

it('shares the buddy request and preserves both partner choices when editing', async () => {
    const friends = [{id: '1', systemId: 'alice'}, {id: '2', systemId: 'bob'}]
    const load = vi.fn(() => of(friends))
    const close = vi.fn()
    TestBed.configureTestingModule({providers: [
        {provide: UserService, useValue: {getBuddies: () => defer(load)}},
        {provide: MatDialogRef, useValue: {close}},
        {provide: MAT_DIALOG_DATA, useValue: [{id: 'lab', degree: {id: 'degree'}}, {friends}, 'student']}
    ]})
    const fixture = TestBed.createComponent(StudentCreateApplicationComponent)
    await fixture.whenStable()
    expect(load).toHaveBeenCalledOnce()
    fixture.componentInstance.onSubmit()
    expect(close).toHaveBeenCalledWith({labwork: 'lab', applicant: 'student', friends: ['1', '2']})
})
