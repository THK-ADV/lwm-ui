import {TestBed} from '@angular/core/testing'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {UserService} from '../services/user.service'
import {SearchComponent} from './search.component'

it('limits rendered suggestions but searches the full student list without another request', async () => {
    const users = Array.from({length: 100}, (_, i) => ({
        id: String(i), systemId: 'id' + i, lastname: 'Student', firstname: String(i), email: ''
    }))
    const allStudentsRestricted = vi.fn(() => of(users))
    TestBed.configureTestingModule({providers: [{provide: UserService, useValue: {allStudentsRestricted}}]})
    const fixture = TestBed.createComponent(SearchComponent)
    fixture.componentRef.setInput('courseId', 'course')
    await fixture.whenStable()

    const search = fixture.componentInstance
    expect(search.suggestions()).toHaveLength(search.limit)
    search.userControl.setValue('ID99')
    expect(search.suggestions().map(item => item.user)).toEqual([users[99]])
    search.userControl.reset()
    expect(search.query()).toBe('')
    expect(allStudentsRestricted).toHaveBeenCalledExactlyOnceWith('course')
})
