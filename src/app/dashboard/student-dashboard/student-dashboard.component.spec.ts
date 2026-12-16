import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, Router} from '@angular/router'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {DashboardService} from '../../services/dashboard.service'
import {StudentDashboardComponent} from './student-dashboard.component'

it('lists supervised courses and those of own report cards, which link to the applied labwork', async () => {
    const course = (id: string) => ({id, abbreviation: id.toUpperCase()})
    const labwork = (id: string) => ({course: course(id), entries: []})
    const navigate = vi.fn()
    const dashboard = {
        user: {id: 'student'},
        schedules: [labwork('a'), labwork('a')],
        reportCards: [labwork('b'), labwork('b'), labwork('without-application')],
        labworkApplications: [{labwork: {id: 'lab', course: 'b'}}]
    }
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {}},
            {provide: Router, useValue: {navigate}},
            {provide: DashboardService, useValue: {getStudentDashboard: () => of(dashboard)}}
        ]
    }).overrideComponent(StudentDashboardComponent, {set: {template: '', imports: []}})
    await TestBed.compileComponents()
    const component = TestBed.createComponent(StudentDashboardComponent).componentInstance

    expect(component.courses()).toEqual([course('a'), course('b')])
    component.routeToReportCards(course('a'))
    expect(navigate).not.toHaveBeenCalled()
    component.routeToReportCards(course('b'))
    expect(navigate).toHaveBeenCalledWith(['reportCards/labworks/lab/students/student'], {relativeTo: {}})
})
