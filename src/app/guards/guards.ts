import {inject} from '@angular/core'
import {CanActivateFn, Router} from '@angular/router'
import {defaultIfEmpty, map} from 'rxjs'
import {UserContext} from '../security/user-context'

export const dashboardGuard: CanActivateFn = () =>
    inject(Router).createUrlTree([inject(UserContext).employeeDashboard() ? '/e' : '/s'])

export const studentStatusGuard: CanActivateFn = () =>
    !inject(UserContext).employeeDashboard() || inject(Router).createUrlTree(['/e'])

export const employeeStatusGuard: CanActivateFn = () =>
    inject(UserContext).employeeDashboard() || inject(Router).createUrlTree(['/s'])

export const courseGuard: CanActivateFn = route => {
    const router = inject(Router)
    const user = inject(UserContext)
    const courseId = route.paramMap.get('cid')!
    return user.load(router.currentNavigation()!.id).pipe(
        map(() => user.canAccessCourse(courseId) || router.createUrlTree(['/'])),
        defaultIfEmpty(false)
    )
}

// The parent has already refreshed this course's grants.
export const labworkGuard: CanActivateFn = route =>
    inject(UserContext).canViewLabwork(route.paramMap.get('cid')!) || inject(Router).createUrlTree(['/'])

export const manageCourseGuard: CanActivateFn = route =>
    inject(UserContext).canManageCourse(route.paramMap.get('cid')!) || inject(Router).createUrlTree(['/'])
