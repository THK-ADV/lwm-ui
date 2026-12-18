import {toSignal} from '@angular/core/rxjs-interop'
import {Component, inject, Signal} from '@angular/core'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {catchError, EMPTY, of, startWith, Subject, switchMap} from 'rxjs'
import {UserOverview, UserService} from '../services/user.service'
import {UserSyncResult, UserSyncService} from '../services/user-sync.service'
import {AlertService} from '../services/alert.service'
import {AbstractTableComponent} from '../abstract-table/abstract-table.component'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {formatUser} from '../utils/component.utils'
import {propertyOf} from '../utils/functions'

@Component({
    selector: 'lwm-user',
    templateUrl: './user.component.html',
    styleUrls: ['./user.component.scss'],
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class UserComponent {
    private readonly service = inject(UserService)
    private readonly userSyncService = inject(UserSyncService)
    private readonly alertService = inject(AlertService)

    private readonly refresh = new Subject<void>()
    readonly users: Signal<UserOverview[] | null | undefined> = toSignal(
        this.refresh.pipe(
            startWith(undefined),
            // A failed refresh keeps the users that are already there.
            switchMap(() => this.service.getOverview().pipe(catchError(() => (this.users() ? EMPTY : of(null)))))
        )
    )
    columns: TableHeaderColumn[]

    constructor() {
        this.columns = [
            {attr: 'lastname', title: 'Nachname'},
            {attr: 'firstname', title: 'Vorname'},
            {attr: 'systemId', title: 'GMID'},
            {attr: 'email', title: 'Email'},
            {attr: 'enrollment', title: 'Studiengang'}
        ]
    }

    // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
    onEdit = (user: UserOverview) => this.userSyncService.sync(user.id).subscribe(this.onUpdateSuccess)

    tableContent = (model: Readonly<UserOverview>, attr: string): string => {
        switch (attr) {
            case 'enrollment':
                return model.enrollment ?? ''
            default:
                return propertyOf(model, attr)
        }
    }

    onUpdateSuccess = (res: UserSyncResult) => {
        this.refresh.next()
        this.alertService.reportSuccess(`Daten von ${formatUser(res.updated)} abgeglichen.`)
    }
}
