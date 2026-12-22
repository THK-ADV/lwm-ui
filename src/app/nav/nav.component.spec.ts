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
    const user = {id: 'u', campusId: 'ada', firstname: 'Ada', lastname: 'Alpha', email: ''}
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

it('shows each course once when two permissions refer to the same module', () => {
    TestBed.configureTestingModule({providers: [provideRouter([]), {provide: Keycloak, useValue: {}}]})
    const fixture = TestBed.createComponent(NavComponent)
    const course = {id: 'same', abbreviation: 'AP1'}
    fixture.componentRef.setInput('authorities', [
        {id: 'a', course, role: {label: 'Hilfskraft'}},
        {id: 'b', course, role: {label: 'Modulmitarbeiter'}}
    ])
    expect(fixture.componentInstance.moduleAuthorities()).toHaveLength(1)
})

it('tells modules with the same abbreviation apart by their lecturer', () => {
    TestBed.configureTestingModule({providers: [provideRouter([]), {provide: Keycloak, useValue: {}}]})
    const fixture = TestBed.createComponent(NavComponent)
    const user = {id: 'u', campusId: 'cid', firstname: 'Grace', lastname: 'Hopper'}
    const module = (id: string, lecturerLastname: string) => ({
        id,
        user,
        role: {label: 'Modulmitarbeiter'},
        course: {id, abbreviation: 'MA1', lecturerLastname}
    })
    fixture.componentRef.setInput('authorities', [module('b', 'Turing'), module('a', 'Lovelace')])
    fixture.detectChanges()

    const links = fixture.debugElement.queryAll(By.css('a[mat-list-item]'))
    expect(links.map(link => link.nativeElement.textContent.trim().replace(/\s+/g, ' '))).toEqual([
        'MA1 Lovelace',
        'MA1 Turing'
    ])
})
