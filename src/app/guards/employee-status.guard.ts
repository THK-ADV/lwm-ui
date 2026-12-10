import {inject} from '@angular/core'
import {CanActivateFn, Router} from '@angular/router'
import {KeycloakTokenService} from '../services/keycloak-token.service'

export const employeeStatusGuard: CanActivateFn = () => {
    const tokenService = inject(KeycloakTokenService)
    const isEmployee = tokenService.hasUserStatus('employee') || tokenService.hasUserStatus('lecturer')
    return isEmployee || inject(Router).createUrlTree(['/'])
}
