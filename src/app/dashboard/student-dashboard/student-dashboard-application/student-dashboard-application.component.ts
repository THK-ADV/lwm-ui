import {Component, input, linkedSignal, ChangeDetectionStrategy} from '@angular/core'
import {LabworkApplicationAtom} from '../../../models/labwork.application.model'
import {StudentAtom} from '../../../models/user.model'
import {LabworkAtom} from '../../../models/labwork.model'
import {ApplicationListComponent} from '../../../application-list/application-list.component'

@Component({
    selector: 'lwm-student-dashboard-application',
    templateUrl: './student-dashboard-application.component.html',
    styleUrls: ['./student-dashboard-application.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ApplicationListComponent]
})
export class StudentDashboardApplicationComponent {

    readonly student = input.required<StudentAtom>()
    readonly labworks = input.required<LabworkAtom[]>()
    readonly labworkApplications = input.required<LabworkApplicationAtom[]>()

    // the applications of the student including the changes made in this view
    protected readonly applications = linkedSignal(() => this.labworkApplications())

    hasLabworksToApplyFor = () =>
        this.labworks().filter(_ => _.subscribable).length > 0

    onApplicationChange = ([app, action]: [Readonly<LabworkApplicationAtom>, ('add' | 'delete' | 'update')]) => {
        switch (action) {
            case 'add':
                this.applications.update(xs => [...xs, app])
                break
            case 'delete':
                this.applications.update(xs => xs.filter(x => app.id !== x.id))
                break
            case 'update':
                this.applications.update(xs => xs.map(x => x.id === app.id ? app : x))
                break
        }
    }
}
