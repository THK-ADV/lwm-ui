import {Component, inject} from '@angular/core'
import {LoadingService} from '../services/loading.service'
import {MatProgressBar} from '@angular/material/progress-bar'

@Component({
    selector: 'lwm-progress-bar',
    templateUrl: './progress-bar.component.html',
    imports: [MatProgressBar]
})
export class ProgressBarComponent {
    readonly isLoading = inject(LoadingService).isSpinning
}
