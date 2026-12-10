import {Component} from '@angular/core'
import {Router, RouterOutlet} from '@angular/router'
import {KeycloakTokenService} from './services/keycloak-token.service'
import {AuthorityService} from './services/authority.service'
import {fetchCurrentUserAuthoritiesOrCreateNewUser$} from './utils/role-checker'
import {AuthorityAtom} from './models/authority.model'
import {Observable} from 'rxjs'
import {UserService} from './services/user.service'
import {AlertService} from './services/alert.service'
import {AsyncPipe} from '@angular/common'
import {AlertComponent} from './alert/alert.component'
import {ProgressBarComponent} from './progress-bar/progress-bar.component'
import {NavComponent} from './nav/nav.component'

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    standalone: true,
    imports: [NavComponent, ProgressBarComponent, AlertComponent, RouterOutlet, AsyncPipe]
})
export class AppComponent {

    readonly auths$: Observable<AuthorityAtom[]>

    constructor(
        private readonly router: Router,
        private readonly tokenService: KeycloakTokenService,
        private readonly authorityService: AuthorityService,
        private readonly userService: UserService,
        private readonly alertService: AlertService
    ) {
        this.auths$ = fetchCurrentUserAuthoritiesOrCreateNewUser$(authorityService, tokenService, userService, alertService)
    }
}
