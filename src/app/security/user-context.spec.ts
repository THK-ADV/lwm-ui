import {TestBed} from '@angular/core/testing'
import {firstValueFrom, of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {UserRole} from '../models/role.model'
import {AuthorityService} from '../services/authority.service'
import {KeycloakTokenService} from '../services/keycloak-token.service'
import {UserService} from '../services/user.service'
import {UserContext} from './user-context'

function setup() {
    const user = {systemId: 'one', id: '1'}
    const token = {get: vi.fn<() => string | undefined>(() => 'one')}
    const getOwn = vi.fn(() =>
        of([{id: 'employee', user: {...user, systemId: token.get()!}, role: {label: UserRole.employee}}])
    )
    const createFromToken = vi.fn(() => of(user))
    TestBed.configureTestingModule({
        providers: [
            {provide: KeycloakTokenService, useValue: token},
            {provide: UserService, useValue: {createFromToken}},
            {provide: AuthorityService, useValue: {getOwn}}
        ]
    })
    return {context: TestBed.inject(UserContext), token, getOwn, createFromToken}
}

it('shares parent and child resolution but reloads for a new navigation or identity', async () => {
    const {context, token, getOwn} = setup()
    const [role] = await firstValueFrom(context.load(1))
    await firstValueFrom(context.load(1))
    expect(getOwn).toHaveBeenCalledTimes(1)
    const admin = {...role, id: 'admin-grant', role: {label: UserRole.admin}}
    context.updateRole(admin)
    expect(context.canManageCourse('course')).toBe(true)
    context.updateRole(admin, true)
    expect(context.canManageCourse('course')).toBe(false)
    expect(context.authorities()).toEqual([role])
    await firstValueFrom(context.load(2))
    token.get.mockReturnValue('two')
    await firstValueFrom(context.load(2))
    expect(getOwn).toHaveBeenCalledTimes(3)
    expect(context.currentUser()?.systemId).toBe('two')
})

it('creates an unknown user once before resolving the navigation', async () => {
    const {context, getOwn, createFromToken} = setup()
    getOwn.mockReturnValueOnce(throwError(() => ({status: 409})))
    await firstValueFrom(context.load(1))
    await firstValueFrom(context.load(1))
    expect(createFromToken).toHaveBeenCalledOnce()
    expect(getOwn).toHaveBeenCalledTimes(2)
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
    const {context, token, getOwn, createFromToken} = setup()
    const [role] = await firstValueFrom(context.load(1))
    context.updateRole({...role, id: 'admin', role: {label: UserRole.admin}})
    expect(context.isAdmin()).toBe(true)
    if (reason === 'missing') token.get.mockReturnValue(undefined)
    else getOwn.mockReturnValueOnce(throwError(() => ({status: reason})))

    expect(await firstValueFrom(context.load(2), {defaultValue: null})).toBeNull()
    expect(await firstValueFrom(context.load(2), {defaultValue: null})).toBeNull()
    expect(getOwn).toHaveBeenCalledTimes(reason === 'missing' ? 1 : 2)
    expect(context.currentUser()).toBeUndefined()
    expect(context.isAdmin()).toBe(false)
    expect(context.accessDenied()).toBe(true)
    expect(createFromToken).not.toHaveBeenCalled()
    token.get.mockReturnValue('one')
    await firstValueFrom(context.load(3))
    expect(context.accessDenied()).toBe(false)
})

it('does not repeat registration after access has been denied', async () => {
    const {context, getOwn, createFromToken} = setup()
    getOwn.mockReturnValueOnce(throwError(() => ({status: 409}))).mockReturnValueOnce(throwError(() => ({status: 403})))
    await firstValueFrom(context.load(1), {defaultValue: null})
    expect(context.accessDenied()).toBe(true)
    expect(createFromToken).toHaveBeenCalledOnce()
    expect(getOwn).toHaveBeenCalledTimes(2)
})
