import {Injectable, inject} from '@angular/core'
import Keycloak from 'keycloak-js'
import {mapUndefined} from '../utils/functions'

export type KeycloakTokenKey = 'systemId' | 'status'

export type KeycloakUserStatus = 'employee' | 'student' | 'lecturer'

@Injectable({
    providedIn: 'root'
})
export class KeycloakTokenService {
    private readonly keycloak = inject(Keycloak)

    get = (key: KeycloakTokenKey): string | undefined =>
        mapUndefined(this.keycloak.tokenParsed, t => t[key])

    hasUserStatus = (status: KeycloakUserStatus): boolean =>
        this.get('status') === status

    getUserStatus = (): KeycloakUserStatus | undefined => {
        const status = this.get('status')

        if (!status) {
            return undefined
        }

        switch (status) {
            case 'student':
                return 'student'
            case 'employee':
                return 'employee'
            case 'lecturer':
                return 'lecturer'
            default:
                return undefined
        }
    }
}
