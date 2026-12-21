import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {defer, of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {UserService} from '../services/user.service'
import {ApplicationDialogComponent} from './application-dialog.component'

it('shows the CampusID, checks reciprocity by CampusID and submits only the chosen UUID', async () => {
    const partner = {id: 'partner', campusId: 'amuster', systemId: 'legacy'}
    const buddy = vi.fn(() => of({message: 'Gegenseitig'}))
    const close = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {
                provide: UserService,
                useValue: {
                    getBuddies: () => of([partner, {id: 'me', campusId: 'self'}, {id: 'old', campusId: '???'}]),
                    buddy
                }
            },
            {provide: MatDialogRef, useValue: {close}},
            {
                provide: MAT_DIALOG_DATA,
                useValue: {mode: 'self', applicantId: 'me', labwork: {id: 'lab', degree: {id: 'd'}}}
            }
        ]
    })
    const fixture = TestBed.createComponent(ApplicationDialogComponent)
    await fixture.whenStable()
    const dialog = fixture.componentInstance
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
    const student = {id: '1', campusId: 'alice', firstname: 'Alice', lastname: 'A'}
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

it.each(['pending', 'failed', 'missing', 'changed'])(
    'protects saved partners and requires an explicit change after a confirmed missing option (%s)',
    async state => {
        const options = new Subject<{id: string; campusId: string}[]>()
        const close = vi.fn()
        TestBed.configureTestingModule({
            providers: [
                {provide: UserService, useValue: {getBuddies: () => options}},
                {provide: MatDialogRef, useValue: {close}},
                {
                    provide: MAT_DIALOG_DATA,
                    useValue: {
                        mode: 'self',
                        applicantId: 'student',
                        labwork: {id: 'lab', degree: {id: 'd'}},
                        existing: {friends: [{id: '1'}, {id: '2'}]}
                    }
                }
            ]
        })
        const fixture = TestBed.createComponent(ApplicationDialogComponent)
        await fixture.whenStable()
        const dialog = fixture.componentInstance
        if (state === 'changed') {
            const input: HTMLInputElement = fixture.nativeElement.querySelector('input')
            input.value = ''
            input.dispatchEvent(new Event('input'))
        }
        if (state === 'failed') options.error(new Error('offline'))
        if (state === 'missing' || state === 'changed') options.next([{id: '1', campusId: 'one'}])
        if (state === 'missing') {
            dialog.onSubmit()
            expect(close).not.toHaveBeenCalled()
            expect(dialog.form.controls.friends2.invalid).toBe(true)
            await fixture.whenStable()
            expect(fixture.nativeElement.textContent).toContain('nicht mehr verfügbar')
            dialog.form.controls.friends2.setValue('')
        }
        if (state === 'changed') dialog.form.controls.friends2.setValue({id: '3', campusId: 'three'})
        dialog.onSubmit()
        expect(close).toHaveBeenCalledWith({
            labwork: 'lab',
            applicant: 'student',
            friends: state === 'changed' ? ['3'] : state === 'missing' ? ['1'] : ['1', '2']
        })
    }
)
