import {inject} from '@angular/core'
import {CanActivateFn, Router} from '@angular/router'
import {UserContext} from '../security/user-context'

export const studentStatusGuard: CanActivateFn = () =>
    !inject(UserContext).employeeDashboard() || inject(Router).createUrlTree(['/e'])
