import {Component, OnInit} from '@angular/core'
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

    constructor(private readonly service: LoadingService) {
    }

    ngOnInit() {
    }

    isLoading = (): boolean =>
        this.service.isSpinning()
}
