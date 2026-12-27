import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {BehaviorSubject, of, Subject, throwError} from 'rxjs'
import {UserContext} from '../security/user-context'
import {GroupService} from '../services/group.service'
import {LabworkService} from '../services/labwork.service'
import {GroupsComponent} from './groups.component'

it('keeps the header if the groups fail and ignores groups of a previous labwork', async () => {
    const params = (lid: string) => convertToParamMap({cid: 'c', lid})
    const paramMap = new BehaviorSubject(params('failing'))
    const slow = new Subject<never>()
    const groups = {
        failing: throwError(() => ({status: 500})),
        slow,
        ok: of(['B', 'A'].map(label => ({id: label, label, members: []})))
    }
    TestBed.configureTestingModule({
        providers: [
            {provide: UserContext, useValue: {canManageCourse: (id: string) => id === 'c'}},
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: LabworkService, useValue: {get: (_: string, id: string) => of({id, label: id})}},
            {provide: GroupService, useValue: {getAll: (_: string, id: keyof typeof groups) => groups[id]}}
        ]
    })
    const fixture = TestBed.createComponent(GroupsComponent)
    await fixture.whenStable()
    const root: HTMLElement = fixture.nativeElement
    const cards = () => [...root.querySelectorAll('h2')].map(title => title.textContent.trim())
    expect(root.textContent).toContain('Gruppen für failing')
    expect(cards()).toEqual([])

    paramMap.next(params('slow'))
    fixture.detectChanges()
    expect(slow.observed).toBe(true)
    paramMap.next(params('ok'))
    await fixture.whenStable()
    expect(slow.observed).toBe(false)
    expect(root.textContent).toContain('Gruppen für ok')
    expect(cards()).toEqual(['A - 0 Teilnehmer', 'B - 0 Teilnehmer'])
})
