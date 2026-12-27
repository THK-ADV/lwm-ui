import {TestBed} from '@angular/core/testing'
import {ApplicationLabwork, OwnApplication} from '../models/dashboard.model'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {ApplicationListComponent} from './application-list.component'

describe('Application list', () => {
    const labwork = (id: string, subscribable: boolean): ApplicationLabwork => ({
        id,
        label: id,
        description: '',
        subscribable,
        published: false,
        degree: {id: 'degree'}
    })
    const application: OwnApplication = {
        id: 'a',
        lastModified: new Date(2026, 3, 1),
        labwork: {id: 'closed'},
        friends: []
    }

    function render(labworks: ApplicationLabwork[], apps: OwnApplication[]): string {
        TestBed.configureTestingModule({providers: [{provide: LabworkApplicationService, useValue: {}}]})
        const fixture = TestBed.createComponent(ApplicationListComponent)
        fixture.componentRef.setInput('labworks', labworks)
        fixture.componentRef.setInput('apps', apps)
        fixture.componentRef.setInput('applicantId', 'student')
        fixture.detectChanges()
        return fixture.nativeElement.textContent
    }

    it('keeps an own application visible when no labwork is open for applications', () => {
        const text = render([labwork('closed', false)], [application])
        expect(text).toContain('Warten auf Notenhefte')
        expect(text).not.toContain('keine Praktika')
    })

    it('says so when there is nothing to apply for', () => {
        expect(render([labwork('other', false)], [application])).toContain('keine Praktika')
    })
})
