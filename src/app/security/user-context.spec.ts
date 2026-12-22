import {TestBed} from '@angular/core/testing'
import {firstValueFrom, NEVER, of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {UserRole} from '../models/role.model'
import {AuthorityService} from '../services/authority.service'
import Keycloak from 'keycloak-js'
import {UserService} from '../services/user.service'
import {UserContext} from './user-context'

function setup() {
    const user = {campusId: 'one', id: '1'}
    const token: {preferred_username?: string} = {preferred_username: 'one'}
    const grants = () =>
        of([{id: 'employee', user: {...user, campusId: token.preferred_username}, role: {label: UserRole.employee}}])
    const getOwn = vi.fn(grants)
    const login = vi.fn(grants)
    TestBed.configureTestingModule({
        providers: [
            {provide: Keycloak, useValue: {tokenParsed: token}},
            {provide: UserService, useValue: {login}},
            {provide: AuthorityService, useValue: {getOwn}}
        ]
    })
    return {context: TestBed.inject(UserContext), token, getOwn, login}
}

it('shares parent and child resolution but reloads for a new navigation or identity', async () => {
    const {context, token, getOwn, login} = setup()
    const [role] = await firstValueFrom(context.load(1))
    await firstValueFrom(context.load(1))
    expect(getOwn).not.toHaveBeenCalled()
    const admin = {...role, id: 'admin-grant', role: {label: UserRole.admin}}
    context.updateRole(admin)
    expect(context.canManageCourse('course')).toBe(true)
    context.updateRole(admin, true)
    expect(context.canManageCourse('course')).toBe(false)
    expect(context.authorities()).toEqual([role])
    await firstValueFrom(context.load(2))
    expect(login).toHaveBeenCalledOnce()
    token.preferred_username = 'two'
    await firstValueFrom(context.load(2))
    expect(getOwn).toHaveBeenCalledOnce()
    expect(login).toHaveBeenCalledTimes(2)
    expect(context.currentUser()?.campusId).toBe('two')
})

it('logs in again after cancelling a switch back and forth between identities', async () => {
    const {context, token, login} = setup()
    await firstValueFrom(context.load(1, false))
    token.preferred_username = 'two'
    login.mockReturnValueOnce(NEVER)
    const pending = context.load(2, false).subscribe()
    expect(context.currentUser()).toBeUndefined()
    pending.unsubscribe()
    token.preferred_username = 'one'
    await firstValueFrom(context.load(3, false))
    expect(context.currentUser()?.campusId).toBe('one')
    expect(login).toHaveBeenCalledTimes(3)
})

it('resyncs once when authorities later return a conflict', async () => {
    const {context, getOwn, login} = setup()
    await firstValueFrom(context.load(0))
    login.mockClear()
    getOwn.mockClear()
    getOwn.mockReturnValueOnce(throwError(() => ({status: 409})))
    await firstValueFrom(context.load(1))
    await firstValueFrom(context.load(1))
    expect(login).toHaveBeenCalledOnce()
    expect(getOwn).toHaveBeenCalledOnce()
})

it('restricts management to the right course and ignores a course-bound admin grant', async () => {
    const {context} = setup()
    const [role] = await firstValueFrom(context.load(1))
    const course = {id: 'mine', abbreviation: 'M'}
    context.updateRole({...role, course, id: 'legacy', role: {label: UserRole.admin}})
    expect(context.isAdmin()).toBe(false)
    expect(context.canManageCourse('mine')).toBe(false)
    context.updateRole({...role, course, id: 'manager', role: {label: UserRole.courseManager}})
    expect(context.canManageCourse('mine')).toBe(true)
    expect(context.canManageCourse('other')).toBe(false)
})

it.each(['missing', 401, 403])('clears the previous identity on %s and cancels navigation', async reason => {
    const {context, token, getOwn, login} = setup()
    const [role] = await firstValueFrom(context.load(1))
    context.updateRole({...role, id: 'admin', role: {label: UserRole.admin}})
    expect(context.isAdmin()).toBe(true)
    login.mockClear()
    if (reason === 'missing') token.preferred_username = undefined
    else getOwn.mockReturnValueOnce(throwError(() => ({status: reason})))

    expect(await firstValueFrom(context.load(2), {defaultValue: null})).toBeNull()
    expect(await firstValueFrom(context.load(2), {defaultValue: null})).toBeNull()
    expect(getOwn).toHaveBeenCalledTimes(reason === 'missing' ? 0 : 1)
    expect(context.currentUser()).toBeUndefined()
    expect(context.isAdmin()).toBe(false)
    expect(context.accessDenied()).toBe(true)
    expect(login).not.toHaveBeenCalled()
    token.preferred_username = 'one'
    await firstValueFrom(context.load(3))
    expect(context.accessDenied()).toBe(false)
})

it('does not repeat registration after access has been denied', async () => {
    const {context, getOwn, login} = setup()
    await firstValueFrom(context.load(0))
    login.mockClear()
    getOwn.mockClear()
    getOwn.mockReturnValueOnce(throwError(() => ({status: 409})))
    login.mockReturnValueOnce(throwError(() => ({status: 403})))
    await firstValueFrom(context.load(1), {defaultValue: null})
    expect(context.accessDenied()).toBe(true)
    expect(login).toHaveBeenCalledOnce()
    expect(getOwn).toHaveBeenCalledOnce()
})

it('does not request authorities after a failed first login', async () => {
    const {context, getOwn, login} = setup()
    login.mockReturnValueOnce(throwError(() => ({status: 403})))
    await firstValueFrom(context.load(1), {defaultValue: null})
    expect(context.accessDenied()).toBe(true)
    expect(getOwn).not.toHaveBeenCalled()
    expect(login).toHaveBeenCalledOnce()
})

it.each([0, 400, 500])('offers a new attempt after a technical login failure (%s)', async status => {
    const {context, login} = setup()
    login.mockReturnValueOnce(throwError(() => ({status})))
    await firstValueFrom(context.load(1, false), {defaultValue: null})
    expect(context.unavailable()).toBe(true)
    expect(context.accessDenied()).toBe(false)
    expect(context.currentUser()).toBeUndefined()
    await firstValueFrom(context.load(2, false))
    expect(context.unavailable()).toBe(false)
    expect(context.currentUser()?.id).toBe('1')
    expect(login).toHaveBeenCalledTimes(2)
})

it("drops only the previous lecturer's own CourseManager grant of the updated course", async () => {
    const {context} = setup()
    const [role] = await firstValueFrom(context.load(1))
    const mine = {id: 'mine', abbreviation: 'M'}
    const grant = (id: string, label: UserRole, course = mine) => ({...role, id, course, role: {label}})
    const manager = grant('manager', UserRole.courseManager)
    const employee = grant('employee-mine', UserRole.courseEmployee)
    const other = grant('other', UserRole.courseManager, {id: 'other', abbreviation: 'O'})
    ;[manager, employee, other].forEach(a => context.updateRole(a))
    const course = (lecturer: string) =>
        ({id: 'mine', lecturer: {id: lecturer}}) as Parameters<UserContext['lecturerChanged']>[1]

    context.lecturerChanged('1', course('1'))
    context.lecturerChanged('someone', course('2'))
    expect(context.canManageCourse('mine')).toBe(true)

    context.lecturerChanged('1', course('2'))
    expect(context.authorities()).toEqual([role, employee, other])
    expect(context.canManageCourse('mine')).toBe(false)
    expect(context.canAccessCourse('mine')).toBe(true)

    context.updateRole(manager)
    context.updateRole({...role, id: 'admin', role: {label: UserRole.admin}})
    context.lecturerChanged('1', course('2'))
    expect(context.canManageCourse('mine')).toBe(true)
})
