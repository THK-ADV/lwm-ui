import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {UserService} from '../services/user.service'
import {SearchComponent} from './search.component'

const grant = (course: string, id = 'me') => ({course: {id: course}, user: {id}, role: {label: 'Hilfskraft'}})

it('loads students on first use, limits rendered suggestions but searches the full student list without another request', async () => {
    const users = Array.from({length: 100}, (_, i) => ({
        id: String(i),
        campusId: 'id' + i,
        systemId: 'legacy' + i,
        lastname: 'Student',
        firstname: String(i),
        email: ''
    }))
    const allStudentsRestricted = vi.fn(() => of(users))
    TestBed.configureTestingModule({providers: [{provide: UserService, useValue: {allStudentsRestricted}}]})
    const fixture = TestBed.createComponent(SearchComponent)
    fixture.componentRef.setInput('authorities', [grant('course')])
    await fixture.whenStable()

    expect(allStudentsRestricted).not.toHaveBeenCalled()
    fixture.nativeElement.querySelector('input').dispatchEvent(new Event('focus'))
    await fixture.whenStable()

    const search = fixture.componentInstance
    expect(search.suggestions()).toHaveLength(search.limit)
    search.userControl.setValue('ID99')
    expect(search.suggestions().map(item => item.user)).toEqual([users[99]])
    expect(search.suggestions()[0].label).toBe('Student, 99 (id99)')
    search.userControl.setValue('legacy99')
    expect(search.matches()).toEqual([])
    search.userControl.reset()
    expect(search.query()).toBe('')
    expect(allStudentsRestricted).toHaveBeenCalledExactlyOnceWith('course')
})

it('discards suggestions when a different course is revoked or the user changes', async () => {
    const student = {id: 'student', campusId: 's', lastname: 'Student', firstname: 'A'}
    const pending = new Subject<(typeof student)[]>()
    const allStudentsRestricted = vi
        .fn()
        .mockReturnValueOnce(of([student]))
        .mockReturnValueOnce(pending)
        .mockReturnValue(of([]))
    TestBed.configureTestingModule({providers: [{provide: UserService, useValue: {allStudentsRestricted}}]})
    const fixture = TestBed.createComponent(SearchComponent)
    const search = fixture.componentInstance
    const roles = (...courses: ReturnType<typeof grant>[]) => fixture.componentRef.setInput('authorities', courses)
    roles(grant('a'), grant('b'))
    search.used.set(true)
    await fixture.whenStable()
    expect(search.suggestions()).toHaveLength(1)
    roles(grant('b'), grant('a'))
    await fixture.whenStable()
    expect(allStudentsRestricted).toHaveBeenCalledOnce()

    roles(grant('a'))
    fixture.detectChanges()
    expect(search.suggestions()).toEqual([])
    expect(allStudentsRestricted).toHaveBeenCalledTimes(2)
    pending.next([student])
    await fixture.whenStable()
    expect(search.suggestions()).toHaveLength(1)
    roles(grant('a', 'other'))
    await fixture.whenStable()
    expect(search.suggestions()).toEqual([])
    expect(allStudentsRestricted.mock.calls).toEqual([['a'], ['a'], ['a']])
})
