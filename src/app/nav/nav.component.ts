import {Component, DestroyRef, computed, inject, input, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {from} from 'rxjs'
import {AuthorityAtom} from '../models/authority.model'
import {Config} from '../models/config.model'
import {User} from '../models/user.model'
import Keycloak from 'keycloak-js'
import {getInitials} from '../utils/component.utils'
import {firstByKey} from '../utils/group-by'
import {isAdmin} from '../utils/role-checker'
import {
    NavigationEnd,
    NavigationSkipped,
    NavigationSkippedCode,
    Router,
    RouterLink,
    RouterLinkActive
} from '@angular/router'
import {switchMap} from 'rxjs/operators'
import {MiscLink, standardMiscLinks} from './misc-links'
import {MatNavList, MatListItem} from '@angular/material/list'
import {MatSidenavContainer, MatSidenav, MatSidenavContent} from '@angular/material/sidenav'
import {SearchComponent} from '../search/search.component'
import {MatIcon} from '@angular/material/icon'
import {MatIconButton} from '@angular/material/button'
import {MatToolbar} from '@angular/material/toolbar'
import {injectNarrow} from '../utils/breakpoints'

type ModuleAuthority = AuthorityAtom & Required<Pick<AuthorityAtom, 'course'>>

const isModuleAuthority = (a: AuthorityAtom): a is ModuleAuthority => a.course !== undefined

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
    private readonly destroyRef = inject(DestroyRef)

    readonly authorities = input.required<AuthorityAtom[]>()

    readonly configs: Config[] = Config.All()
    readonly miscLinks: MiscLink[] = standardMiscLinks()

    readonly user = computed<User>(() => this.authorities()[0].user)
    readonly moduleAuthorities = computed(() => {
        const courses = firstByKey(this.authorities().filter(isModuleAuthority), grant => grant.course.id)
        return [...courses.values()].sort(
            (a, b) =>
                a.course.abbreviation.localeCompare(b.course.abbreviation) ||
                (a.course.lecturer?.lastname ?? '').localeCompare(b.course.lecturer?.lastname ?? '')
        )
    })
    readonly isAdmin = computed(() => isAdmin(this.authorities()))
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

    logout = (): void => {
        from(this.router.navigate(['/']))
            .pipe(
                switchMap(_ => from(this.keycloak.logout())),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe()
    }

    openLink = (link: MiscLink) => {
        switch (link.url.kind) {
            case 'internal':
                void this.router.navigate([link.url.path])
                break
            case 'external':
                window.open(link.url.path, '_blank')
                break
        }
    }
}
