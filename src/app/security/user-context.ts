import {computed, inject, Injectable, signal} from '@angular/core'
import {CanActivateFn, ResolveFn, Router} from '@angular/router'
import {catchError, defaultIfEmpty, EMPTY, filter, map, of, tap, throwError} from 'rxjs'
import {AuthorityAtom} from '../models/authority.model'
import {CourseAtom} from '../models/course.model'
import {AuthorityService} from '../services/authority.service'
import Keycloak from 'keycloak-js'
import {campusIdFromToken} from '../models/user.model'
import {UserService} from '../services/user.service'
import {UserRole} from '../models/role.model'
import {isAdmin, hasCourseRole} from '../utils/role-checker'

@Injectable({providedIn: 'root'})
export class UserContext {
    private readonly service = inject(AuthorityService)
    private readonly users = inject(UserService)
    private readonly keycloak = inject(Keycloak)
    private readonly roles = signal<AuthorityAtom[]>([])
    private resolved?: {navigationId: number; campusId: string}

    private readonly failure = signal<'denied' | 'unavailable' | null>(null)
    readonly accessDenied = computed(() => this.failure() === 'denied')
    readonly unavailable = computed(() => this.failure() === 'unavailable')
    readonly authorities = this.roles.asReadonly()
    readonly currentUser = computed(() => this.authorities()[0]?.user)
    readonly isAdmin = computed(() => isAdmin(this.authorities()))
    readonly employeeDashboard = computed(
        () => this.isAdmin() || this.authorities().some(a => !a.course && a.role.label === UserRole.employee)
    )

    canAccessCourse(courseId: string) {
        return (
            this.isAdmin() ||
            hasCourseRole(
                this.authorities(),
                courseId,
                UserRole.courseManager,
                UserRole.courseEmployee,
                UserRole.courseAssistant
            )
        )
    }

    canViewLabwork(courseId: string) {
        return this.canManageCourse(courseId) || hasCourseRole(this.authorities(), courseId, UserRole.courseEmployee)
    }

    canManageCourse(courseId: string) {
        return this.isAdmin() || hasCourseRole(this.authorities(), courseId, UserRole.courseManager)
    }

    load(navigationId: number, refresh = true) {
        const campusId = campusIdFromToken(this.keycloak.tokenParsed)
        if (!campusId) {
            this.resolved = undefined
            this.roles.set([])
            this.failure.set('denied')
            return EMPTY
        }
        const sameUser = this.resolved?.campusId === campusId
        if (sameUser && this.resolved?.navigationId === navigationId) {
            return this.failure() ? EMPTY : of(this.authorities())
        }
        const signedIn = sameUser && !!this.currentUser()
        if (signedIn && !refresh) return of(this.authorities())

        this.failure.set(null)
        if (!signedIn) this.roles.set([])
        const authorities = signedIn
            ? this.service
                  .getOwn()
                  .pipe(catchError(error => (error.status === 409 ? this.users.login() : throwError(() => error))))
            : this.users.login()

        return authorities.pipe(
            catchError(error => {
                this.failure.set([401, 403, 409].includes(error.status) ? 'denied' : 'unavailable')
                return of([])
            }),
            tap(roles => {
                this.resolved = {navigationId, campusId}
                this.roles.set(roles)
                if (!roles.length && !this.failure()) this.failure.set('denied')
            }),
            filter(roles => roles.length > 0)
        )
    }

    // Mirrors the backend: a new lecturer takes over only the previous lecturer's CourseManager grant.
    lecturerChanged(previousLecturer: string, course: CourseAtom) {
        if (previousLecturer === course.lecturer.id || previousLecturer !== this.currentUser()?.id) return
        this.roles.update(roles =>
            roles.filter(a => a.course?.id !== course.id || a.role.label !== UserRole.courseManager)
        )
    }

    updateRole(authority: AuthorityAtom, removed = false) {
        if (authority.user.id !== this.currentUser()?.id) return
        this.roles.update(roles => (removed ? roles.filter(a => a.id !== authority.id) : [...roles, authority]))
    }
}

// Child guards need the server's grants before Angular runs any resolvers.
export const loadUser: CanActivateFn = () =>
    inject(UserContext)
        .load(inject(Router).currentNavigation()!.id, false)
        .pipe(
            map(() => true),
            defaultIfEmpty(false)
        )

export const resolveUser: ResolveFn<AuthorityAtom[]> = () =>
    inject(UserContext).load(inject(Router).currentNavigation()!.id)
