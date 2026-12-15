import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {firstValueFrom} from 'rxjs'
import {vi} from 'vitest'
import {AlertService} from './alert.service'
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

    http.deleteById('rooms', 'r').subscribe()
    backend.expectOne({method: 'DELETE', url: 'rooms/r'}).flush({})
    http.delete('courses/c/labworks/l/scheduleEntries').subscribe()
    backend.expectOne({method: 'DELETE', url: 'courses/c/labworks/l/scheduleEntries'}).flush({})
})

it('reports and propagates the status used to register a new user', async () => {
    const alert = vi.spyOn(TestBed.inject(AlertService), 'reportLWMError')
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
        const response = firstValueFrom(TestBed.inject(HttpService).getAll('authorities'))
        TestBed.inject(HttpTestingController).expectOne('authorities')
            .flush({message: 'Unbekannt'}, {status: 409, statusText: 'Conflict'})
        const error = {status: 409, message: 'Unbekannt'}
        await expect(response).rejects.toEqual(error)
        expect(alert).toHaveBeenCalledExactlyOnceWith(error)
    } finally {
        log.mockRestore()
    }
})
