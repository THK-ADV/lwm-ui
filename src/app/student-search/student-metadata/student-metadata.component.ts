import {Component, input} from '@angular/core'
import {UserOverview} from '../../services/user.service'
import {formatUser} from '../../utils/component.utils'
import {MatIcon} from '@angular/material/icon'

@Component({
    selector: 'lwm-student-metadata',
    templateUrl: './student-metadata.component.html',
    styleUrls: ['./student-metadata.component.scss'],
    imports: [MatIcon]
})
export class StudentMetadataComponent {
    readonly student = input.required<UserOverview>()
    readonly formatUser = formatUser
}
