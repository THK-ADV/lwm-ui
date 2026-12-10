import {inject} from '@angular/core'
import {CanActivateFn, Router} from '@angular/router'
import {KeycloakTokenService} from '../services/keycloak-token.service'

export const dashboardGuard: CanActivateFn = () => {
    const router = inject(Router)
    const status = inject(KeycloakTokenService).getUserStatus()

    switch (status) {
        case 'student':
            return router.navigate(['/s'])
        case 'employee':
        case 'lecturer':
            return router.navigate(['/e'])
        default:
            return new Promise<boolean>(() => false)
    }
}
