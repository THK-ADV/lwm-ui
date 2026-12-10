import {Component, OnInit, inject} from '@angular/core'
import {LoadingService} from '../services/loading.service'
import {MatProgressBar} from '@angular/material/progress-bar'

@Component({
    selector: 'lwm-progress-bar',
    templateUrl: './progress-bar.component.html',
    styleUrls: ['./progress-bar.component.scss'],
    standalone: true,
    imports: [MatProgressBar]
})
export class ProgressBarComponent implements OnInit {
    private readonly service = inject(LoadingService)

    ngOnInit() {
    }

    isLoading = (): boolean =>
        this.service.isSpinning()
}
