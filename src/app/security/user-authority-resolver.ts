import {inject} from '@angular/core'
import {ActivatedRoute, ResolveFn} from '@angular/router'
import {AuthorityAtom} from '../models/authority.model'
import {fetchCurrentUserAuthorities$, isAdmin, isCourseManager} from '../utils/role-checker'
import {AuthorityService} from '../services/authority.service'
import {KeycloakTokenService} from '../services/keycloak-token.service'

export const userAuths = (route: ActivatedRoute): AuthorityAtom[] => route.snapshot.data.userAuths

export const hasCourseManagerPermission = (route: ActivatedRoute, courseId: string) => {
    const auths = userAuths(route)
    return isCourseManager(auths, courseId) || isAdmin(auths)
}

export const userAuthorityResolver: ResolveFn<AuthorityAtom[]> = () =>
    fetchCurrentUserAuthorities$(inject(AuthorityService), inject(KeycloakTokenService))
