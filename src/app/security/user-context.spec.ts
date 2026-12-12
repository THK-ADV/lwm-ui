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
    const token = {get: vi.fn(() => 'one')}
    const getAuthorities = vi.fn(systemId => of([{id: 'employee', user: {...user, systemId}, role: {label: UserRole.employee}}]))
    const createFromToken = vi.fn(() => of(user))
    TestBed.configureTestingModule({providers: [
        {provide: KeycloakTokenService, useValue: token},
        {provide: UserService, useValue: {createFromToken}},
        {provide: AuthorityService, useValue: {getAuthorities}}
    ]})
    return {context: TestBed.inject(UserContext), token, getAuthorities, createFromToken}
}

it('shares parent and child resolution but reloads for a new navigation or identity', async () => {
    const {context, token, getAuthorities} = setup()
    const [role] = await firstValueFrom(context.load(1))
    await firstValueFrom(context.load(1))
    expect(getAuthorities).toHaveBeenCalledTimes(1)
    const admin = {...role, id: 'admin-grant', role: {id: 'admin', label: UserRole.admin}}
    context.updateRole(admin)
    expect(context.canManageCourse('course')).toBe(true)
    context.updateRole(admin, true)
    expect(context.canManageCourse('course')).toBe(false)
    expect(context.authorities()).toEqual([role])
    await firstValueFrom(context.load(2))
    token.get.mockReturnValue('two')
    await firstValueFrom(context.load(2))
    expect(getAuthorities.mock.calls).toEqual([['one'], ['one'], ['two']])
    expect(context.currentUser()?.systemId).toBe('two')
})

it('creates an unknown user once before resolving the navigation', async () => {
    const {context, getAuthorities, createFromToken} = setup()
    getAuthorities.mockReturnValueOnce(throwError(() => ({status: 409})))
    await firstValueFrom(context.load(1))
    await firstValueFrom(context.load(1))
    expect(createFromToken).toHaveBeenCalledOnce()
    expect(getAuthorities).toHaveBeenCalledTimes(2)
})
