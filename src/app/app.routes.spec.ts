import {TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import Keycloak from 'keycloak-js'
import {of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {routes} from './app.routes'
import {AuthorityAtom} from './models/authority.model'
import {UserRole} from './models/role.model'
import {UserContext} from './security/user-context'
import {AuthorityService} from './services/authority.service'
import {UserService} from './services/user.service'

function setup(...roles: UserRole[]) {
    const user = {id: 'person', campusId: 'ada', firstname: 'Ada', lastname: 'Alpha'}
    const grants: AuthorityAtom[] = roles.map(label => ({
        id: label,
        user,
        role: {label},
        course: [UserRole.courseEmployee, UserRole.courseAssistant, UserRole.courseManager].includes(label)
            ? {id: 'ap1', abbreviation: 'AP1'}
            : undefined
    }))
    const getOwn = vi.fn(() => of(grants))
    const login = vi.fn(() => of(grants))
    const tokenParsed = {preferred_username: 'ADA', 'campus-affiliation-type': ['student', 'employee']}
    TestBed.configureTestingModule({
        providers: [
            provideRouter(routes),
            {provide: Keycloak, useValue: {tokenParsed}},
            {provide: AuthorityService, useValue: {getOwn}},
            {provide: UserService, useValue: {login}}
        ]
    })
    return {tokenParsed, router: TestBed.inject(Router), context: TestBed.inject(UserContext), login, getOwn}
}

it.each([
    [UserRole.student, UserRole.admin],
    [UserRole.student, UserRole.employee],
    [UserRole.employee, UserRole.student]
])('opens the staff dashboard with %s and %s and accepts a module link', async (first, second) => {
    const {router, getOwn, login} = setup(first, second, UserRole.courseEmployee)
    await router.navigateByUrl('/s')
    expect(router.url).toBe('/e')
    expect(getOwn).not.toHaveBeenCalled()
    await router.navigateByUrl('/e/courses/ap1')
    expect(router.url).toBe('/e/courses/ap1')
    expect(getOwn).toHaveBeenCalledOnce()
    expect(login).toHaveBeenCalledOnce()
})

it('allows an assistant to open only their assigned course without granting staff access', async () => {
    const {router, context, getOwn} = setup(UserRole.student, UserRole.courseAssistant)
    await router.navigateByUrl('/e/courses/ap1')
    expect(router.url).toBe('/e/courses/ap1')
    expect(getOwn).not.toHaveBeenCalled()
    expect(context.canManageCourse('ap1')).toBe(false)
    await router.navigateByUrl('/e/courses/ap2')
    expect(router.url).toBe('/s')
    await router.navigateByUrl('/e/users')
    expect(router.url).toBe('/s')
    getOwn.mockReturnValueOnce(of([]))
    await router.navigateByUrl('/e/courses/ap1')
    expect(context.accessDenied()).toBe(true)
})

it('does not render a dashboard if the backend rejects the profile', async () => {
    const {router, context, login, getOwn} = setup(UserRole.admin)
    login.mockReturnValueOnce(throwError(() => ({status: 403})))
    expect(await router.navigateByUrl('/')).toBe(false)
    expect(getOwn).not.toHaveBeenCalled()
    expect(context.accessDenied()).toBe(true)
})

it('drops cached administration on a change of CampusID inside a reused route', async () => {
    const {router, context, login, getOwn, tokenParsed} = setup(UserRole.admin)
    await router.navigateByUrl('/')
    expect(router.url).toBe('/e')
    tokenParsed.preferred_username = 'bob'
    login.mockReturnValueOnce(
        of([
            {
                id: 'student',
                user: {id: '2', campusId: 'bob', firstname: 'Bob', lastname: 'Beta'},
                role: {label: UserRole.student},
                course: undefined
            }
        ])
    )
    await router.navigateByUrl('/e/users')
    expect(router.url).toBe('/s')
    expect(context.currentUser()?.campusId).toBe('bob')
    expect(context.isAdmin()).toBe(false)
    expect(login).toHaveBeenCalledTimes(2)
    expect(getOwn).not.toHaveBeenCalled()
})

it('routes both calendar links through the course guard', async () => {
    const {router} = setup(UserRole.student, UserRole.courseAssistant)
    await router.navigateByUrl('/s/courses/ap1/scheduleEntries/x')
    expect(router.url).toBe('/e/courses/ap1/scheduleEntries/x')
    for (const prefix of ['s', 'e']) {
        await router.navigateByUrl('/' + prefix + '/courses/ap2/scheduleEntries/x')
        expect(router.url).toBe('/s')
    }
})

it('only exposes permitted pages in an assistant’s own module', async () => {
    const {router} = setup(UserRole.student, UserRole.courseAssistant)
    for (const page of ['applications', 'groups', 'groups/1', 'graduates', 'reportCardEntryType', 'chain']) {
        await router.navigateByUrl('/e/courses/ap1/labworks/1/' + page)
        expect(router.url).toBe('/s')
    }
    await router.navigateByUrl('/e/courses/ap1/semesters/s1/statistics')
    expect(router.url).toBe('/e/courses/ap1/semesters/s1/statistics')
})

it('allows module staff to read applications but reserves editing groups for managers', async () => {
    const {router} = setup(UserRole.employee, UserRole.courseEmployee)
    await router.navigateByUrl('/e/courses/ap1/labworks/1/applications')
    expect(router.url).toBe('/e/courses/ap1/labworks/1/applications')
    await router.navigateByUrl('/e/courses/ap1/labworks/1/groups/1')
    expect(router.url).toBe('/e')
})

it('keeps both course and labwork parameters available to a manager', async () => {
    const {router} = setup(UserRole.employee, UserRole.courseManager)
    await router.navigateByUrl('/e/courses/ap1/labworks/lab/ignored')
    expect(router.url).toBe('/e')
    await router.navigateByUrl('/e/courses/ap1/labworks/lab/graduates')
    expect(router.url).toBe('/e/courses/ap1/labworks/lab/graduates')
    let route = router.routerState.snapshot.root
    while (route.firstChild) route = route.firstChild
    expect(route.data['params']).toEqual({course: 'ap1', labwork: 'lab'})
    await router.navigateByUrl('/e/courses/ap1/labworks/lab/groups/1')
    expect(router.url).toBe('/e/courses/ap1/labworks/lab/groups/1')
})
