import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {firstValueFrom} from 'rxjs'
import {Time} from '../models/time.model'
import {DashboardService} from './dashboard.service'

const slot = {date: '2026-10-25', start: '08:00:00', end: '09:30:00'}

function setup() {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]})
    return {service: TestBed.inject(DashboardService), http: TestBed.inject(HttpTestingController)}
}

it('reads appointments as local days and clock times', async () => {
    const {service, http} = setup()
    const response = firstValueFrom(service.getStudentDashboard())
    http.expectOne('dashboard').flush({
        semester: {label: 'WS', start: '2026-09-01', end: '2027-02-28'},
        labworks: [],
        labworkApplications: [{id: 'app', lastModified: '2026-10-01T12:30', labwork: {id: 'lab'}, friends: []}],
        reportCards: [{id: 'lab', entries: [{...slot, label: 'Card'}]}],
        schedules: [{id: 'lab', entries: [{...slot, id: 'entry'}]}]
    })

    const dashboard = await response
    const expected = {
        date: new Date(2026, 9, 25),
        start: Time.fromTimeString('08:00'),
        end: Time.fromTimeString('09:30')
    }
    expect(dashboard.reportCards[0].entries).toEqual([{...expected, label: 'Card'}])
    expect(dashboard.schedules[0].entries).toEqual([{...expected, id: 'entry'}])
    expect(dashboard.labworkApplications[0].lastModified).toEqual(new Date(2026, 9, 1, 12, 30))
})

it('asks for the own or all entries of an employee', () => {
    const {service, http} = setup()
    service.getEmployeeDashboard(false).subscribe()
    expect(http.expectOne(request => request.url === 'dashboard').request.params.toString()).toBe(
        'ownEntriesOnly=false'
    )
})
