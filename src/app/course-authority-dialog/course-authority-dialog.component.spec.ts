import {UserContext} from '../security/user-context'
import {TestBed} from '@angular/core/testing'
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {UserRole} from '../models/role.model'
import {AlertService} from '../services/alert.service'
import {AuthorityService} from '../services/authority.service'
import {RoleService} from '../services/role.service'
import {UserService} from '../services/user.service'
import {CourseAuthorityUpdateDialogComponent} from './course-authority-dialog.component'

it('assigns the selected role, resets both fields and updates the counts and the own permissions', async () => {
    const user = {id: 'student', firstname: 'A', lastname: 'B', campusId: 'ab'}
    const role = {id: 'assistant', label: UserRole.courseAssistant}
    const authority = {id: 'auth', user, role}
    const service = {
        getAuthoritiesForCourse: () => of([]),
        create: vi.fn(() => of(authority)),
        delete: vi.fn(() => of(authority))
    }
    const updateRole = vi.fn()
    const reportSuccess = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {updateRole}},
            {provide: MAT_DIALOG_DATA, useValue: {id: 'course'}},
            {provide: MatDialogRef, useValue: {}},
            {provide: UserService, useValue: {getAllRestricted: () => of([user])}},
            {provide: RoleService, useValue: {courseRelatedRoles: () => of([role])}},
            {provide: AuthorityService, useValue: service},
            {provide: AlertService, useValue: {reportSuccess}}
        ]
    })
    const fixture = TestBed.createComponent(CourseAuthorityUpdateDialogComponent)
    await fixture.whenStable()
    const dialog = fixture.componentInstance
    dialog.authGroup.setValue({user, role})
    dialog.addAuthority()
    await fixture.whenStable()
    expect(service.create).toHaveBeenCalledWith('course', {user: 'student', role: 'assistant'})
    expect(updateRole).toHaveBeenLastCalledWith(authority)
    expect(reportSuccess).toHaveBeenLastCalledWith('B, A (ab) ist jetzt Hilfskraft.')
    expect(dialog.authGroup.getRawValue()).toEqual({user: '', role: ''})
    expect(fixture.nativeElement.textContent).toContain('Mitarbeiter (0) und Hilfskräfte (1)')
    fixture.nativeElement.querySelector('td button').click()
    await fixture.whenStable()
    expect(service.delete).toHaveBeenCalledWith('course', 'auth')
    expect(updateRole).toHaveBeenLastCalledWith(authority, true)
    expect(reportSuccess).toHaveBeenLastCalledWith('B, A (ab) ist nicht mehr Hilfskraft.')
    expect(fixture.nativeElement.querySelector('table')).toBeNull()
})
