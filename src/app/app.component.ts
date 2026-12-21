import {Component, inject} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterOutlet} from '@angular/router'
import {UserContext} from './security/user-context'
import {AlertComponent} from './alert/alert.component'
import {ProgressBarComponent} from './progress-bar/progress-bar.component'
import {NavComponent} from './nav/nav.component'

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    imports: [MatButton, NavComponent, ProgressBarComponent, AlertComponent, RouterOutlet]
})
export class AppComponent {
    readonly user = inject(UserContext)

    retry() {
        window.location.reload()
    }
}
