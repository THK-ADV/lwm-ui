import {Component, input} from '@angular/core'
import {SearchedStudent} from '../students-view-model'
import {formatUser} from '../../utils/component.utils'

@Component({
    selector: 'lwm-student-metadata',
    templateUrl: './student-metadata.component.html',
    styleUrls: ['./student-metadata.component.scss']
})
export class StudentMetadataComponent {
    readonly student = input.required<SearchedStudent>()

    title = () => formatUser(this.student())

    mailtoUrl = () => `mailto:${this.student().email}`

    mailAddress = () => this.student().email

    enrollmentLabel = () => this.student().enrollment
}
