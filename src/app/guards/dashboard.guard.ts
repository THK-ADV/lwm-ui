import {inject} from '@angular/core'
import {CanActivateFn, Router} from '@angular/router'
import {UserContext} from '../security/user-context'

export const dashboardGuard: CanActivateFn = () =>
    inject(Router).createUrlTree([inject(UserContext).employeeDashboard() ? '/e' : '/s'])
