import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {firstValueFrom} from 'rxjs'
import {vi} from 'vitest'
import {ScheduleEntryService} from './schedule-entry.service'
import {AlertService} from './alert.service'
import {ReportCardEntryTypeService} from './report-card-entry-type.service'
import {atomicParams, HttpService} from './http.service'

beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]})
})

afterEach(() => TestBed.inject(HttpTestingController).verify())

it('keeps individual and collection requests distinct', () => {
    const http = TestBed.inject(HttpService)
    const backend = TestBed.inject(HttpTestingController)
    http.putById('courses', 'c', {label: 'Test'}, atomicParams).subscribe()
    const update = backend.expectOne({method: 'PUT', url: 'courses/c?atomic=true'})
    expect(update.request.body).toEqual({label: 'Test'})
    update.flush({})

    http.deleteById('blacklists', 'r').subscribe()
    backend.expectOne({method: 'DELETE', url: 'blacklists/r'}).flush({})
    http.delete('courses/c/labworks/l/scheduleEntries').subscribe()
    backend.expectOne({method: 'DELETE', url: 'courses/c/labworks/l/scheduleEntries'}).flush({})
})

it('reports and propagates the status used to register a new user', async () => {
    const alert = vi.spyOn(TestBed.inject(AlertService), 'reportLWMError')
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
        const response = firstValueFrom(TestBed.inject(HttpService).getAll('authorities'))
        TestBed.inject(HttpTestingController)
            .expectOne('authorities')
            .flush({message: 'Unbekannt'}, {status: 409, statusText: 'Conflict'})
        const error = {status: 409, message: 'Unbekannt'}
        await expect(response).rejects.toEqual(error)
        expect(alert).toHaveBeenCalledExactlyOnceWith(error)
    } finally {
        log.mockRestore()
    }
})

it('shows the reason why a download failed', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
        const fail = (body: string) => {
            const response = firstValueFrom(TestBed.inject(HttpService).download('sheet'))
            TestBed.inject(HttpTestingController)
                .expectOne('sheet')
                .flush(new Blob([body]), {status: 400, statusText: 'Bad Request'})
            return response
        }
        await expect(fail('{"message": "Keine Termine"}')).rejects.toEqual({status: 400, message: 'Keine Termine'})
        await expect(fail('<html>')).rejects.toEqual({status: 400, message: 'Unbekannter Fehler'})
    } finally {
        log.mockRestore()
    }
})

it.each([true, false])('sends one reset request with confirmation set to %s', includeReportCards => {
    TestBed.inject(ScheduleEntryService).delete('c', 'l', includeReportCards).subscribe()
    TestBed.inject(HttpTestingController)
        .expectOne({
            method: 'DELETE',
            url: `courses/c/labworks/l/scheduleEntries?includeReportCards=${includeReportCards}`
        })
        .flush({deleted: 3})
})

it.each([
    [false, {bool: false}],
    [0, {int: 0}]
])('sends the value %s of a batch as its own type', (value, body) => {
    TestBed.inject(ReportCardEntryTypeService).updateMany('c', 'l', ['s'], 'a', 'Testat', value).subscribe()
    const {request} = TestBed.inject(HttpTestingController).expectOne({method: 'PUT'})
    expect(request.body).toEqual({users: ['s'], assignmentEntry: 'a', entryType: 'Testat', ...body})
})
