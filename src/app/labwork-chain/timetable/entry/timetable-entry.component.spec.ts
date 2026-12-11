import {TestBed} from '@angular/core/testing'
import {MatAutocomplete} from '@angular/material/autocomplete'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {By} from '@angular/platform-browser'
import {of, Subject} from 'rxjs'
import {User} from '../../../models/user.model'
import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {TimetableEntryComponent} from './timetable-entry.component'

describe('Timetable supervisors', () => {
    const alice: User = {id: 'a', firstname: 'Alice', lastname: 'A', systemId: 'aa', email: ''}
    const bob: User = {id: 'b', firstname: 'Bob', lastname: 'B', systemId: 'bb', email: ''}

    function setup(currentSupervisors: User[]) {
        const members = new Subject<User[]>()
        const data = {currentSupervisors, allCourseMembers$: members, allRooms$: of([]), mode: DialogMode.edit}
        TestBed.configureTestingModule({
            imports: [TimetableEntryComponent],
            providers: [{provide: MAT_DIALOG_DATA, useValue: data}, {provide: MatDialogRef, useValue: {}}]
        })
        const fixture = TestBed.createComponent(TimetableEntryComponent)
        fixture.detectChanges()
        const autocomplete = fixture.debugElement.query(By.directive(MatAutocomplete)).injector.get(MatAutocomplete)
        const options = () => autocomplete.options.map(option => option.value)
        return {fixture, component: fixture.componentInstance, members, options}
    }

    it('refreshes suggestions after adding and removing a supervisor without typing again', async () => {
        const {fixture, component, members, options} = setup([])
        members.next([alice, bob])
        await fixture.whenStable()
        expect(options()).toEqual([alice, bob])

        component.userFormControl().setValue(alice)
        component.add()
        await fixture.whenStable()
        expect(options()).not.toContain(alice)
        members.next([alice, bob])
        await fixture.whenStable()
        expect(options()).toEqual([bob])

        component.remove(alice)
        members.next([alice, bob])
        await fixture.whenStable()
        expect(options()).toEqual([alice, bob])
    })

    it('rejects a stale selection with an already assigned user ID', () => {
        const {component} = setup([alice])
        component.userFormControl().setValue({...alice})
        component.add()
        expect(component.dataSource.data).toEqual([alice])
    })
})
