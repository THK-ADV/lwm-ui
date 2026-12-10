import {inject} from '@angular/core'
import {CanActivateFn, Router} from '@angular/router'
import {KeycloakTokenService} from '../services/keycloak-token.service'

export const studentStatusGuard: CanActivateFn = () =>
    inject(KeycloakTokenService).hasUserStatus('student') || inject(Router).createUrlTree(['/'])
