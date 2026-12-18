import {Component, inject} from '@angular/core'
import {MatIconButton} from '@angular/material/button'
import {MatIcon} from '@angular/material/icon'
import {AlertService} from '../services/alert.service'

@Component({
    selector: 'app-alert',
    templateUrl: './alert.component.html',
    styleUrls: ['./alert.component.scss'],
    imports: [MatIcon, MatIconButton]
})
export class AlertComponent {
    private readonly service = inject(AlertService)

    readonly alerts = this.service.alerts
    readonly close = this.service.close
}
