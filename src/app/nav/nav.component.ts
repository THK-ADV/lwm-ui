import {Component, computed, inject, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {UserContext} from '../security/user-context'
import Keycloak from 'keycloak-js'
import {getInitials} from '../utils/component.utils'
import {firstByKey} from '../utils/group-by'
import {
    NavigationEnd,
    NavigationSkipped,
    NavigationSkippedCode,
    Router,
    RouterLink,
    RouterLinkActive
} from '@angular/router'
import {MatNavList, MatListItem} from '@angular/material/list'
import {MatSidenavContainer, MatSidenav, MatSidenavContent} from '@angular/material/sidenav'
import {SearchComponent} from '../search/search.component'
import {MatIcon} from '@angular/material/icon'
import {MatIconButton} from '@angular/material/button'
import {MatToolbar} from '@angular/material/toolbar'
import {injectNarrow} from '../utils/breakpoints'

@Component({
    selector: 'app-nav',
    templateUrl: './nav.component.html',
    styleUrls: ['./nav.component.scss'],
    imports: [
        MatToolbar,
        MatIconButton,
        MatIcon,
        SearchComponent,
        MatSidenavContainer,
        MatSidenav,
        RouterLink,
        MatNavList,
        MatListItem,
        RouterLinkActive,
        MatSidenavContent
    ]
})
export class NavComponent {
    private readonly router = inject(Router)
    private readonly keycloak = inject(Keycloak)

    private readonly context = inject(UserContext)
    readonly authorities = this.context.authorities
    readonly user = this.context.currentUser
    readonly isAdmin = this.context.isAdmin

    readonly configs = [
        {label: 'Benutzer', path: 'users'},
        {label: 'Module', path: 'modules'},
        {label: 'Räume', path: 'rooms'},
        {label: 'Studiengänge', path: 'degrees'},
        {label: 'Semester', path: 'semesters'},
        {label: 'Blacklist', path: 'blacklists'}
    ]

    readonly modules = computed(() => {
        const courses = firstByKey(
            this.authorities().flatMap(grant => grant.course ?? []),
            course => course.id
        )
        return [...courses.values()].sort(
            (a, b) =>
                a.abbreviation.localeCompare(b.abbreviation) ||
                (a.lecturerLastname ?? '').localeCompare(b.lecturerLastname ?? '')
        )
    })
    readonly initials = computed(() => getInitials(this.user()))

    protected readonly narrow = injectNarrow()
    private readonly sidenav = viewChild(MatSidenav)
    private readonly content = viewChild(MatSidenavContent)

    constructor() {
        this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
            const samePage =
                event instanceof NavigationSkipped && event.code === NavigationSkippedCode.IgnoredSameUrlNavigation
            if (!(event instanceof NavigationEnd) && !samePage) return
            if (this.narrow()) void this.sidenav()?.close()
            // The router only resets the scroll position of the window.
            if (!samePage) this.content()?.scrollTo({top: 0})
        })
    }

    async logout() {
        await this.router.navigate(['/'])
        await this.keycloak.logout()
    }
}
