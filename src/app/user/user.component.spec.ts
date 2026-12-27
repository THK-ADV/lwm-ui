import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {AlertService} from '../services/alert.service'
import {UserSyncService} from '../services/user-sync.service'
import {UserService} from '../services/user.service'
import {UserComponent} from './user.component'

it('syncs a user only through the button and reloads the list afterwards', async () => {
    const user = {id: 'u', firstname: 'Ada', lastname: 'Alt', campusId: 'aalt', email: 'a@example.org'}
    const updated = {...user, lastname: 'Neu'}
    const synced = new Subject()
    const sync = vi.fn(() => synced)
    const getOverview = vi
        .fn()
        .mockReturnValueOnce(of([user]))
        .mockReturnValueOnce(of([updated]))
    const reportSuccess = vi.fn()
    TestBed.configureTestingModule({
        providers: [
            {provide: UserService, useValue: {getOverview}},
            {provide: UserSyncService, useValue: {sync}},
            {provide: AlertService, useValue: {reportSuccess}}
        ]
    })
    const fixture = TestBed.createComponent(UserComponent)
    await fixture.whenStable()
    const root: HTMLElement = fixture.nativeElement
    root.querySelector<HTMLElement>('td')!.click()
    expect(sync).not.toHaveBeenCalled()

    const button = root.querySelector<HTMLElement>('td button')!
    expect(button.textContent).toContain('Mit LDAP abgleichen')
    button.click()
    expect(sync).toHaveBeenCalledExactlyOnceWith('u')
    synced.next({previous: user, updated})
    await fixture.whenStable()
    expect(reportSuccess).toHaveBeenCalledExactlyOnceWith('Daten von Neu, Ada (aalt) abgeglichen.')
    expect(root.querySelector('td')!.textContent).toBe('Neu')
})
