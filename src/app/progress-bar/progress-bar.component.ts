import {Component, inject, ChangeDetectionStrategy} from '@angular/core'
import {LoadingService} from '../services/loading.service'
import {MatProgressBar} from '@angular/material/progress-bar'

@Component({
    selector: 'lwm-progress-bar',
    templateUrl: './progress-bar.component.html',
    styleUrls: ['./progress-bar.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatProgressBar]
})
export class ProgressBarComponent {
    private readonly service = inject(LoadingService)

    // reads a signal, so the template is re-rendered whenever the loading state changes
    isLoading = (): boolean =>
        this.service.isSpinning()
}
