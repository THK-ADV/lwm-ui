import {LiveAnnouncer} from '@angular/cdk/a11y'
import {inject, Injectable, signal} from '@angular/core'
import {LWMError} from './http.service'

export interface Alert {
    type: 'success' | 'error'
    message: string
}

const successDuration = 5000

/** Messages about what has been done stay for a moment. Problems stay until they are dismissed. */
@Injectable({
    providedIn: 'root'
})
export class AlertService {
    // An open dialog hides the rest of the page from screen readers, but not the announcer.
    private readonly announcer = inject(LiveAnnouncer)
    private readonly current = signal<readonly Alert[]>([])
    readonly alerts = this.current.asReadonly()

    reportSuccess = (message: string) => {
        const alert: Alert = {type: 'success', message}
        this.current.update(alerts => [...alerts, alert])
        void this.announcer.announce(message)
        setTimeout(() => this.close(alert), successDuration)
    }

    // One outage fails several requests of a page, but it only has to be told once.
    reportProblem = (message: string) => {
        if (this.current().some(alert => alert.type === 'error' && alert.message === message)) return
        this.current.update(alerts => [...alerts, {type: 'error', message}])
        void this.announcer.announce(message, 'assertive')
    }

    reportLWMError = ({message, status}: LWMError) =>
        this.reportProblem(
            status === 0
                ? 'Der Server ist nicht erreichbar. Prüfe deine Verbindung und versuche es erneut.'
                : `${message} (Status ${status})`
        )

    reportError = (error: Error) => this.reportProblem(error.message)

    close = (alert: Alert) => this.current.update(alerts => alerts.filter(other => other !== alert))
}
