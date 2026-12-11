import {Component, input, ChangeDetectionStrategy} from '@angular/core'
import {StudentAtom} from '../../models/user.model'
import {formatUser} from '../../utils/component.utils'
import {MatIcon} from '@angular/material/icon'

@Component({
    selector: 'lwm-student-metadata',
    templateUrl: './student-metadata.component.html',
    styleUrls: ['./student-metadata.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatIcon]
})
export class StudentMetadataComponent {

    readonly student = input.required<StudentAtom>()

    title = () =>
        formatUser(this.student())

    mailtoUrl = () =>
        `mailto:${this.student().email}`

    mailAddress = () =>
        this.student().email

    enrollmentLabel = () =>
        this.student().enrollment.label
}
