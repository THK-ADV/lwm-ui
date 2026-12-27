import {BreakpointObserver} from '@angular/cdk/layout'
import {TestBed} from '@angular/core/testing'
import {MatSidenav} from '@angular/material/sidenav'
import {By} from '@angular/platform-browser'
import {provideRouter, Router} from '@angular/router'
import Keycloak from 'keycloak-js'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {UserContext} from '../security/user-context'
import {NavComponent} from './nav.component'

const signedIn = (authorities: {user: object}[]) => ({
    provide: UserContext,
    useValue: {authorities: () => authorities, currentUser: () => authorities[0].user, isAdmin: () => false}
})

// jsdom does not implement scrolling.
const scrollTo = vi.fn()
beforeAll(() => (Element.prototype.scrollTo = scrollTo))
afterAll(() => Reflect.deleteProperty(Element.prototype, 'scrollTo'))
beforeEach(() => scrollTo.mockClear())

async function openDrawer(narrow: boolean) {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([{path: '**', children: []}]),
            {provide: Keycloak, useValue: {}},
            signedIn([{user: {id: 'u', campusId: 'ada', firstname: 'Ada', lastname: 'Alpha'}}]),
            {provide: BreakpointObserver, useValue: {observe: () => of({matches: narrow, breakpoints: {}})}}
        ]
    })
    const fixture = TestBed.createComponent(NavComponent)
    await fixture.whenStable()
    fixture.nativeElement.querySelector('[aria-label="Menü"]').click()
    await fixture.whenStable()
    const drawer: MatSidenav = fixture.debugElement.query(By.directive(MatSidenav)).componentInstance
    expect(drawer.opened).toBe(true)
    return drawer
}

it('closes the drawer after navigating where it covers the page', async () => {
    const drawer = await openDrawer(true)
    expect(drawer.mode).toBe('over')
    await TestBed.inject(Router).navigateByUrl('/e/rooms')
    expect(drawer.opened).toBe(false)
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({top: 0}))
})

it('closes the drawer without scrolling when the active page is selected again', async () => {
    const drawer = await openDrawer(true)
    const router = TestBed.inject(Router)
    await router.navigateByUrl('/e/rooms')
    await drawer.open()
    scrollTo.mockClear()
    await router.navigateByUrl('/e/rooms')
    expect(drawer.opened).toBe(false)
    expect(scrollTo).not.toHaveBeenCalled()
})

it('keeps the sidebar open after navigating where it stands next to the page', async () => {
    const drawer = await openDrawer(false)
    expect(drawer.mode).toBe('side')
    await TestBed.inject(Router).navigateByUrl('/e/rooms')
    expect(drawer.opened).toBe(true)
})

it('lists each module once and tells modules with the same abbreviation apart by their lecturer', () => {
    const user = {id: 'u', campusId: 'cid', firstname: 'Grace', lastname: 'Hopper'}
    const module = (id: string, lecturerLastname: string) => ({
        id,
        user,
        role: {label: 'Modulmitarbeiter'},
        course: {id, abbreviation: 'MA1', lecturerLastname}
    })
    const authorities = [module('b', 'Turing'), module('a', 'Lovelace'), module('a', 'Lovelace')]
    TestBed.configureTestingModule({
        providers: [provideRouter([]), {provide: Keycloak, useValue: {}}, signedIn(authorities)]
    })
    const fixture = TestBed.createComponent(NavComponent)
    fixture.detectChanges()

    const links = fixture.debugElement.queryAll(By.css('a[href^="/e/courses"]'))
    expect(links.map(link => link.nativeElement.textContent.trim().replace(/\s+/g, ' '))).toEqual([
        'MA1 Lovelace',
        'MA1 Turing'
    ])
})
