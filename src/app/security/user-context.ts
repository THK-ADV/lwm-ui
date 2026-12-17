import {computed, inject, Injectable, signal} from '@angular/core'
import {ResolveFn, Router} from '@angular/router'
import {catchError, EMPTY, of, retry, switchMap, tap, throwError} from 'rxjs'
import {AuthorityAtom} from '../models/authority.model'
import {AuthorityService} from '../services/authority.service'
import {KeycloakTokenService} from '../services/keycloak-token.service'
import {UserService} from '../services/user.service'
import {isAdmin, isCourseManager} from '../utils/role-checker'

@Injectable({providedIn: 'root'})
export class UserContext {
    private readonly service = inject(AuthorityService)
    private readonly users = inject(UserService)
    private readonly token = inject(KeycloakTokenService)
    private readonly roles = signal<AuthorityAtom[]>([])
    private navigationId?: number

    readonly authorities = this.roles.asReadonly()
    readonly currentUser = computed(() => this.authorities()[0]?.user)
    readonly isAdmin = computed(() => isAdmin(this.authorities()))

    canManageCourse(courseId: string) {
        return this.isAdmin() || isCourseManager(this.authorities(), courseId)
    }

    load(navigationId: number) {
        const systemId = this.token.get('systemId')
        if (!systemId) return EMPTY
        // Parent resolvers finish before child resolvers in the same navigation.
        if (navigationId === this.navigationId && this.currentUser()?.systemId === systemId) {
            return of(this.authorities())
        }
        if (this.currentUser()?.systemId !== systemId) this.roles.set([])
        return this.service.getOwn().pipe(
            catchError(error =>
                error.status === 409
                    ? this.users.createFromToken().pipe(
                          switchMap(() => this.service.getOwn()),
                          retry(1)
                      )
                    : throwError(() => error)
            ),
            tap(roles => {
                this.navigationId = navigationId
                this.roles.set(roles)
            })
        )
    }

    updateRole(authority: AuthorityAtom, removed = false) {
        if (authority.user.id !== this.currentUser()?.id) return
        this.roles.update(roles => (removed ? roles.filter(a => a.id !== authority.id) : [...roles, authority]))
    }
}

export const resolveUser: ResolveFn<AuthorityAtom[]> = () =>
    inject(UserContext).load(inject(Router).currentNavigation()!.id)
