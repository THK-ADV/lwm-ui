import {Component, inject} from '@angular/core'
import {RouterOutlet} from '@angular/router'
import {KeycloakTokenService} from './services/keycloak-token.service'
import {AuthorityService} from './services/authority.service'
import {fetchCurrentUserAuthoritiesOrCreateNewUser$} from './utils/role-checker'
import {UserService} from './services/user.service'
import {AsyncPipe} from '@angular/common'
import {AlertComponent} from './alert/alert.component'
import {ProgressBarComponent} from './progress-bar/progress-bar.component'
import {NavComponent} from './nav/nav.component'

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    imports: [NavComponent, ProgressBarComponent, AlertComponent, RouterOutlet, AsyncPipe]
})
export class AppComponent {
    readonly auths$ = fetchCurrentUserAuthoritiesOrCreateNewUser$(
        inject(AuthorityService), inject(KeycloakTokenService), inject(UserService)
    )
}
