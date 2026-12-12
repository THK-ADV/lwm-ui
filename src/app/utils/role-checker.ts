import {AuthorityAtom} from '../models/authority.model'
import {UserRole} from '../models/role.model'
import {KeycloakTokenService} from '../services/keycloak-token.service'
import {AuthorityService} from '../services/authority.service'
import {EMPTY, Observable} from 'rxjs'
import {catchError, retry, switchMap} from 'rxjs/operators'
import {UserService} from '../services/user.service'

export const hasAnyRole = (authorities: Readonly<AuthorityAtom[]>, ...roles: UserRole[]): boolean =>
    authorities.some(a => roles.some(role => role === a.role.label))

export const isAdmin = (authorities: Readonly<AuthorityAtom[]>): boolean =>
    hasAnyRole(authorities, UserRole.admin)

export const isCourseManager = (authorities: Readonly<AuthorityAtom[]>, courseId: string): boolean =>
    authorities.some(a => a.course?.id === courseId && a.role.label === UserRole.courseManager)

export const fetchCurrentUserAuthorities$ = (
    authorityService: AuthorityService,
    tokenService: KeycloakTokenService
): Observable<AuthorityAtom[]> => {
    const systemId = tokenService.get('systemId')
    return systemId === undefined ? EMPTY : authorityService.getAuthorities(systemId)
}

export const fetchCurrentUserAuthoritiesOrCreateNewUser$ = (
    authorityService: AuthorityService,
    tokenService: KeycloakTokenService,
    userService: UserService
): Observable<AuthorityAtom[]> =>
    fetchCurrentUserAuthorities$(authorityService, tokenService).pipe(
        catchError(err => {
            if (err.status !== 409) {
                return EMPTY
            }
            return userService.createFromToken().pipe(
                switchMap(user => authorityService.getAuthorities(user.systemId)),
                retry(1)
            )
        })
    )
