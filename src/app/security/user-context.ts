import {computed, inject, Injectable, signal} from '@angular/core'
import {ResolveFn, Router} from '@angular/router'
import {catchError, EMPTY, filter, of, switchMap, tap, throwError} from 'rxjs'
import {AuthorityAtom} from '../models/authority.model'
import {AuthorityService} from '../services/authority.service'
import {KeycloakTokenService} from '../services/keycloak-token.service'
import {UserService} from '../services/user.service'
import {UserRole} from '../models/role.model'
import {isAdmin, hasCourseRole} from '../utils/role-checker'

@Injectable({providedIn: 'root'})
export class UserContext {
    private readonly service = inject(AuthorityService)
    private readonly users = inject(UserService)
    private readonly token = inject(KeycloakTokenService)
    private readonly roles = signal<AuthorityAtom[]>([])
    private resolved?: {navigationId: number; systemId: string}

    private readonly denied = signal(false)
    readonly accessDenied = this.denied.asReadonly()
    readonly authorities = this.roles.asReadonly()
    readonly currentUser = computed(() => this.authorities()[0]?.user)
    readonly isAdmin = computed(() => isAdmin(this.authorities()))

    canManageCourse(courseId: string) {
        return this.isAdmin() || hasCourseRole(this.authorities(), courseId, UserRole.courseManager)
    }

    load(navigationId: number) {
        const systemId = this.token.get('systemId')
        if (!systemId) {
            this.resolved = undefined
            this.roles.set([])
            this.denied.set(true)
            return EMPTY
        }
        // Parent resolvers finish before child resolvers in the same navigation.
        if (navigationId === this.resolved?.navigationId && systemId === this.resolved.systemId) {
            return this.denied() ? EMPTY : of(this.authorities())
        }
        if (this.currentUser()?.systemId !== systemId) this.roles.set([])
        return this.service.getOwn().pipe(
            catchError(error =>
                error.status === 409
                    ? this.users.createFromToken().pipe(switchMap(() => this.service.getOwn()))
                    : throwError(() => error)
            ),
            catchError(error => {
                if (![401, 403, 409].includes(error.status)) return throwError(() => error)
                return of([])
            }),
            tap(roles => {
                this.resolved = {navigationId, systemId}
                this.roles.set(roles)
                this.denied.set(roles.length === 0)
            }),
            filter(roles => roles.length > 0)
        )
    }

    updateRole(authority: AuthorityAtom, removed = false) {
        if (authority.user.id !== this.currentUser()?.id) return
        this.roles.update(roles => (removed ? roles.filter(a => a.id !== authority.id) : [...roles, authority]))
    }
}

export const resolveUser: ResolveFn<AuthorityAtom[]> = () =>
    inject(UserContext).load(inject(Router).currentNavigation()!.id)
