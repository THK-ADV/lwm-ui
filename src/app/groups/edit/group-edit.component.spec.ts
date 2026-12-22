import {signal} from '@angular/core'
import {UserContext} from '../../security/user-context'
import {TestBed} from '@angular/core/testing'
import {MatAutocomplete} from '@angular/material/autocomplete'
import {MatDialog} from '@angular/material/dialog'
import {By} from '@angular/platform-browser'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {defer, of} from 'rxjs'
import {vi} from 'vitest'
import {AlertService} from '../../services/alert.service'
import {GroupService} from '../../services/group.service'
import {LwmService} from '../../services/lwm.service'
import {UserService} from '../../services/user.service'
import {ConfirmationResult} from '../../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {GroupEditComponent} from './group-edit.component'

it('keeps moved students assigned and makes removed students available without reloading', async () => {
    const alice = {id: 'a', firstname: 'Alice', lastname: 'A', campusId: 'aa', email: ''}
    const bob = {...alice, id: 'b', firstname: 'Bob'}
    const groups = [
        {id: 'one', label: 'A', members: [alice]},
        {id: 'two', label: 'B', members: []}
    ]
    const move = vi.fn(() => of({reportCardEntries: 3}))
    const reportSuccess = vi.fn()
    const open = vi.fn(() => ({afterClosed: () => of(ConfirmationResult.ok)}))
    const canManage = signal(false)
    const load = vi.fn(() => of([alice, bob]))
    const paramMap = of(convertToParamMap({cid: 'course', lid: 'lab', gid: 'one'}))
    TestBed.configureTestingModule({
        providers: [
            {
                provide: UserContext,
                useValue: {
                    currentUser: () => ({id: 'a'}),
                    canManageCourse: (id: string) => id === 'course' && canManage()
                }
            },
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: GroupService, useValue: {getAll: () => of(groups)}},
            {provide: UserService, useValue: {getAllRestricted: () => defer(load)}},
            {provide: AlertService, useValue: {reportSuccess}},
            {provide: MatDialog, useValue: {open}},
            {
                provide: LwmService,
                useValue: {
                    moveStudentToGroup: move,
                    insertStudentIntoGroup: () => of({reportCardEntries: 0}),
                    removeStudentFromGroup: () => of({reportCardEntries: 0})
                }
            }
        ]
    })
    const fixture = TestBed.createComponent(GroupEditComponent)
    await fixture.whenStable()
    const editor = fixture.componentInstance
    const gradingButtons = () =>
        Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).filter(button =>
            button.textContent.includes('Sofort')
        )
    expect(gradingButtons()).toHaveLength(0)
    expect(fixture.nativeElement.textContent).toContain('Verschieben')
    expect(fixture.nativeElement.textContent).not.toContain('Entfernen')
    expect(fixture.nativeElement.querySelector('input')).toBeNull()
    expect(load).not.toHaveBeenCalled()
    canManage.set(true)
    await fixture.whenStable()
    expect(gradingButtons().map(button => button.disabled)).toEqual([true, true])
    const autocomplete = fixture.debugElement.query(By.directive(MatAutocomplete)).injector.get(MatAutocomplete)
    const options = () => autocomplete.options.map(option => option.value)
    expect(options()).toEqual([bob])
    editor.move(editor.group()!, alice, editor.otherGroups()[0])
    expect(move).toHaveBeenCalledWith('course', {labwork: 'lab', student: 'a', srcGroup: 'one', destGroup: 'two'})
    expect(reportSuccess).toHaveBeenCalledWith('moved into group B and updated 3 report card entries')
    editor.addStudentFormGroup.controls.member.setValue(bob)
    editor.add(editor.group()!)
    await fixture.whenStable()
    expect(options()).toEqual([])
    expect(gradingButtons().map(button => button.disabled)).toEqual([false, false])
    expect(editor.otherGroups()[0].members).toEqual([alice])
    expect(editor.group()?.members).toEqual([bob])
    editor.delete(editor.group()!, bob)
    expect(open).toHaveBeenLastCalledWith(expect.anything(), {
        data: expect.objectContaining({body: {kind: 'text', value: expect.stringContaining('Notenheft')}})
    })
    await fixture.whenStable()
    expect(options()).toEqual([bob])
    expect(load).toHaveBeenCalledOnce()
    expect(groups[0].members).toEqual([alice])
})
