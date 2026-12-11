import {MediaMatcher} from '@angular/cdk/layout'
import {Component, DestroyRef, Signal, computed, inject, input, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {from, identity} from 'rxjs'
import {AuthorityAtom} from '../models/authority.model'
import {Config} from '../models/config.model'
import {User} from '../models/user.model'
import {CourseAtom} from '../models/course.model'
import Keycloak from 'keycloak-js'
import {getInitials} from '../utils/component.utils'
import {isAdmin} from '../utils/role-checker'
import {ActivatedRoute, Router, RouterLink, RouterLinkActive} from '@angular/router'
import {partition, subscribe} from '../utils/functions'
import {switchMap} from 'rxjs/operators'
import {MiscLink, standardMiscLinks} from './misc-links'
import {MatNavList, MatListSubheaderCssMatStyler, MatListItem} from '@angular/material/list'
import {MatSidenavContainer, MatSidenav, MatSidenavContent} from '@angular/material/sidenav'
import {SearchComponent} from '../search/search.component'
import {MatIcon} from '@angular/material/icon'
import {MatIconButton} from '@angular/material/button'
import {MatToolbar} from '@angular/material/toolbar'

type ModuleAuthority = AuthorityAtom & { course: CourseAtom }

const isModuleAuthority = (a: AuthorityAtom): a is ModuleAuthority =>
    a.course !== undefined

@Component({
    selector: 'app-nav',
    templateUrl: './nav.component.html',
    styleUrls: ['./nav.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatToolbar, MatIconButton, MatIcon, SearchComponent, MatSidenavContainer, MatSidenav, RouterLink, MatNavList, MatListSubheaderCssMatStyler, MatListItem, RouterLinkActive, MatSidenavContent]
})
export class NavComponent {
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)
    private readonly keycloak = inject(Keycloak)
    private readonly destroyRef = inject(DestroyRef)

    readonly authorities = input.required<AuthorityAtom[]>()

    readonly configs: Config[] = Config.All()
    readonly miscLinks: MiscLink[] = standardMiscLinks()

    private readonly partitionedAuthorities = computed(() =>
        partition(this.authorities(), a => a.course === undefined)
    )

    readonly user = computed<User>(() => this.authorities()[0].user)

    readonly moduleAuthorities = computed<ModuleAuthority[]>(() =>
        this.partitionedAuthorities()[1]
            .filter(isModuleAuthority)
            .sort((a, b) => a.course.abbreviation.localeCompare(b.course.abbreviation))
    )

    readonly hasModuleAuthorities = computed(() => this.moduleAuthorities().length > 0)
    readonly isAdmin = computed(() => isAdmin(this.partitionedAuthorities()[0]))
    readonly initials = computed(() => getInitials(this.user()))

    readonly isMobile: Signal<boolean>

    constructor() {
        const mobileQuery = inject(MediaMatcher).matchMedia('(max-width: 600px)')
        const isMobile = signal(mobileQuery.matches)
        const mobileQueryListener = () => isMobile.set(mobileQuery.matches)
        mobileQuery.addListener(mobileQueryListener)
        this.isMobile = isMobile.asReadonly()

        this.destroyRef.onDestroy(() => mobileQuery.removeListener(mobileQueryListener))
    }

    logout = (): void => {
        subscribe(
            from(this.router.navigate(['/'])).pipe(
                switchMap(_ => from(this.keycloak.logout())),
                takeUntilDestroyed(this.destroyRef)
            ),
            identity
        )
    }

    openLink = (link: MiscLink) => {
        switch (link.url.kind) {
            case 'internal':
                this.router.navigate([link.url.path])
                break
            case 'external':
                window.open(link.url.path, '_blank')
                break
        }
    }
}
