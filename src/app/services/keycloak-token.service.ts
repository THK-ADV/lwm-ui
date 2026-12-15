import {Injectable, inject} from '@angular/core'
import Keycloak from 'keycloak-js'

export type KeycloakTokenKey = 'systemId' | 'status'

export type KeycloakUserStatus = 'employee' | 'student' | 'lecturer'

@Injectable({
    providedIn: 'root'
})
export class KeycloakTokenService {
    private readonly keycloak = inject(Keycloak)

    get = (key: KeycloakTokenKey): string | undefined =>
        this.keycloak.tokenParsed?.[key]

    hasUserStatus = (status: KeycloakUserStatus): boolean =>
        this.get('status') === status
}
