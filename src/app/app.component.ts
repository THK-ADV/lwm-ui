import {Component, inject, ChangeDetectionStrategy} from '@angular/core'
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
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [NavComponent, ProgressBarComponent, AlertComponent, RouterOutlet, AsyncPipe]
})
export class AppComponent {
    private readonly router = inject(Router)
    private readonly tokenService = inject(KeycloakTokenService)
    private readonly authorityService = inject(AuthorityService)
    private readonly userService = inject(UserService)
    private readonly alertService = inject(AlertService)

    readonly auths$: Observable<AuthorityAtom[]>

    constructor() {
        this.auths$ = fetchCurrentUserAuthoritiesOrCreateNewUser$(this.authorityService, this.tokenService, this.userService, this.alertService)
    }
}
