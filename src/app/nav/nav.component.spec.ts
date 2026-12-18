import {BreakpointObserver} from '@angular/cdk/layout'
import {TestBed} from '@angular/core/testing'
import {MatSidenav} from '@angular/material/sidenav'
import {By} from '@angular/platform-browser'
import {provideRouter, Router} from '@angular/router'
import Keycloak from 'keycloak-js'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {NavComponent} from './nav.component'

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
            {provide: BreakpointObserver, useValue: {observe: () => of({matches: narrow, breakpoints: {}})}}
        ]
    })
    const fixture = TestBed.createComponent(NavComponent)
    const user = {id: 'u', systemId: 'ada', firstname: 'Ada', lastname: 'Alpha', email: ''}
    fixture.componentRef.setInput('authorities', [{id: 'a', user, role: {id: 'r', label: 'Mitarbeiter'}}])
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

it.each([{metaKey: true}, {ctrlKey: true}])('toggles the sidebar with the shortcut %o', async modifier => {
    const drawer = await openDrawer(false)
    const press = (init: KeyboardEventInit) => {
        const event = new KeyboardEvent('keydown', {key: 'b', bubbles: true, cancelable: true, ...init})
        document.body.dispatchEvent(event)
        return event.defaultPrevented
    }
    expect(press({})).toBe(false)
    expect(drawer.opened).toBe(true)
    expect(press(modifier)).toBe(true)
    expect(drawer.opened).toBe(false)
    press(modifier)
    expect(drawer.opened).toBe(true)
})
