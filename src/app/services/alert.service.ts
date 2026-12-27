import {Injectable} from '@angular/core'
import {LWMError} from './http.service'
import {Subject} from 'rxjs'

export interface Alert {
    type: 'success' | 'danger'
    lines: string[]
}

@Injectable({
    providedIn: 'root'
})
export class AlertService {
    private _alerts = new Subject<Alert>()

    alerts = () => this._alerts.asObservable()

    reportAlert = (alert: Alert) => this._alerts.next(alert)

    reportSuccess = (message: string) => this.reportAlert({type: 'success', lines: [message]})

    reportLWMError = (error: LWMError) =>
        this.reportAlert({type: 'danger', lines: [`${error.message} (status: ${error.status})`]})

    reportError = (error: Error) => this.reportAlert({type: 'danger', lines: [error.message]})
}
