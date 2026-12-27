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

it('shows the list as it is after the latest sync, even if reading it fails', () => {
    const user = {id: 'u', firstname: 'Ada', lastname: 'Alt', campusId: 'aalt', email: 'a@example.org'}
    const reads = [1, 2, 3, 4].map(() => new Subject<unknown[]>())
    const getOverview = vi.fn()
    for (const read of reads) getOverview.mockReturnValueOnce(read)
    TestBed.configureTestingModule({
        providers: [
            {provide: UserService, useValue: {getOverview}},
            {provide: UserSyncService, useValue: {sync: () => of({previous: user, updated: user})}},
            {provide: AlertService, useValue: {reportSuccess: vi.fn()}}
        ]
    })
    const component = TestBed.createComponent(UserComponent).componentInstance
    reads[0].next([user])
    component.onSync({...user, enrollment: null})
    component.onSync({...user, enrollment: null})
    expect(getOverview).toHaveBeenCalledTimes(3)
    reads[2].next([{...user, lastname: 'Neu'}])
    reads[1].next([user])
    expect(component.users()).toEqual([{...user, lastname: 'Neu'}])

    component.onSync({...user, enrollment: null})
    reads[3].error(new Error('offline'))
    expect(component.users()).toEqual([{...user, lastname: 'Neu'}])
})
