import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {firstValueFrom} from 'rxjs'
import {TimetableService} from './timetable.service'

it('adds and changes local blacklists through the timetable of the course', async () => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]})
    const service = TestBed.inject(TimetableService)
    const http = TestBed.inject(HttpTestingController)
    const body = {label: 'Exam', date: '2026-12-01', start: '08:00:00', end: '10:00:00', global: false}
    const timetable = {
        id: 'tt',
        start: '2026-10-01',
        labwork: {id: 'lab', course: 'c'},
        entries: [],
        localBlacklist: [{...body, id: 'b'}]
    }

    const added = firstValueFrom(service.addBlacklist('c', 'tt', body))
    const post = http.expectOne('courses/c/timetables/tt/blacklists')
    expect(post.request.method).toBe('POST')
    expect(post.request.body).toEqual(body)
    post.flush(timetable)
    expect((await added).localBlacklist[0].date).toEqual(new Date(2026, 11, 1))

    const updated = firstValueFrom(service.updateBlacklist('c', 'tt', 'b', body))
    const put = http.expectOne('courses/c/timetables/tt/blacklists/b')
    expect(put.request.method).toBe('PUT')
    expect(put.request.body).toEqual(body)
    put.flush(timetable)
    expect((await updated).localBlacklist.map(b => b.id)).toEqual(['b'])
    http.verify()
})
