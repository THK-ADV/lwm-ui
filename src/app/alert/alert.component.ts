import {Component, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {Alert, AlertService} from '../services/alert.service'
import {debounceTime} from 'rxjs/operators'
import {SafeHtmlPipe} from '../pipe/safe-html.pipe'
import {NgbAlert} from '@ng-bootstrap/ng-bootstrap/alert'

@Component({
    selector: 'app-alert',
    templateUrl: './alert.component.html',
    styleUrls: ['./alert.component.scss'],
    imports: [NgbAlert, SafeHtmlPipe]
})
export class AlertComponent {
    private readonly alertService = inject(AlertService)

    readonly alerts = signal<Alert[]>([])

    constructor() {
        const alerts = this.alertService.alerts()

        alerts.pipe(takeUntilDestroyed()).subscribe(a => this.alerts.update(xs => [...xs, a]))

        alerts.pipe(debounceTime(3000), takeUntilDestroyed()).subscribe(a => this.close(a))
    }

    close = (alert: Alert) =>
        this.alerts.update(xs => xs.filter(x => x !== alert))
}
