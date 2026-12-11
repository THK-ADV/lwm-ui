import {Component, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {Alert, AlertService} from '../services/alert.service'
import {subscribe} from '../utils/functions'
import {debounceTime} from 'rxjs/operators'
import {SafeHtmlPipe} from '../pipe/safe-html.pipe'
import {NgbAlert} from '@ng-bootstrap/ng-bootstrap/alert'

@Component({
    selector: 'app-alert',
    templateUrl: './alert.component.html',
    styleUrls: ['./alert.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [NgbAlert, SafeHtmlPipe]
})
export class AlertComponent {
    private readonly alertService = inject(AlertService)

    readonly alerts = signal<Alert[]>([])

    constructor() {
        const alerts = this.alertService.alerts()

        subscribe(
            alerts.pipe(takeUntilDestroyed()),
            a => this.alerts.update(xs => [...xs, a])
        )

        subscribe(
            alerts.pipe(debounceTime(3000), takeUntilDestroyed()), // wait 3 seconds until closing the alert
            a => this.close(a)
        )
    }

    close = (alert: Alert) =>
        this.alerts.update(xs => xs.filter(x => x !== alert))
}
