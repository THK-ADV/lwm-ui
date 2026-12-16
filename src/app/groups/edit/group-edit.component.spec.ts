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
    const alice = {id: 'a', firstname: 'Alice', lastname: 'A', systemId: 'aa', email: ''}
    const bob = {...alice, id: 'b', firstname: 'Bob'}
    const labwork = {course: 'course', id: 'lab'}
    const groups = [
        {id: 'one', labwork, members: [alice]},
        {id: 'two', labwork, members: []}
    ]
    const load = vi.fn(() => of([alice, bob]))
    const paramMap = of(convertToParamMap({cid: 'course', lid: 'lab', gid: 'one'}))
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: GroupService, useValue: {getAllWithFilter: () => of(groups)}},
            {provide: UserService, useValue: {getAllRestricted: () => defer(load)}},
            {provide: AlertService, useValue: {reportSuccess: vi.fn()}},
            {provide: MatDialog, useValue: {open: () => ({afterClosed: () => of(ConfirmationResult.ok)})}},
            {
                provide: LwmService,
                useValue: {
                    moveStudentToGroup: () =>
                        of({changedMembership: true, newMembership: {group: 'two'}, updatedReportCardEntries: []}),
                    insertStudentIntoGroup: () => of({membership: {}, reportCardEntries: []}),
                    removeStudentFromGroup: () => of({changedMembership: true, reportCardEntries: []})
                }
            }
        ]
    })
    const fixture = TestBed.createComponent(GroupEditComponent)
    await fixture.whenStable()
    const editor = fixture.componentInstance
    const autocomplete = fixture.debugElement.query(By.directive(MatAutocomplete)).injector.get(MatAutocomplete)
    const options = () => autocomplete.options.map(option => option.value)
    expect(options()).toEqual([bob])
    editor.move(editor.group()!, alice, editor.otherGroups()[0])
    editor.addStudentFormGroup.controls.member.setValue(bob)
    editor.add(editor.group()!)
    await fixture.whenStable()
    expect(options()).toEqual([])
    expect(editor.otherGroups()[0].members).toEqual([alice])
    expect(editor.group()?.members).toEqual([bob])
    editor.delete(editor.group()!, bob)
    await fixture.whenStable()
    expect(options()).toEqual([bob])
    expect(load).toHaveBeenCalledOnce()
    expect(groups[0].members).toEqual([alice])
})
