import {MatDialog} from '@angular/material/dialog'
import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {BlacklistService} from '../services/blacklist.service'
import {BlacklistComponent} from './blacklist.component'

it.each([
    ['asks for the day after choosing a single day', false, 2],
    ['does not ask for the day after leaving the page', true, 1]
])('%s', (_, leave, dialogs) => {
    const decision = new Subject<'first'>()
    const open = vi
        .fn()
        .mockReturnValueOnce({afterClosed: () => decision})
        .mockReturnValue({afterClosed: () => of(undefined)})
    TestBed.configureTestingModule({
        providers: [
            {provide: MatDialog, useValue: {open}},
            {provide: BlacklistService, useValue: {getAllWithFilter: () => of([])}}
        ]
    })
    const fixture = TestBed.createComponent(BlacklistComponent)
    fixture.componentInstance.onCreate()
    if (leave) fixture.destroy()
    decision.next('first')
    expect(open).toHaveBeenCalledTimes(dialogs)
})
