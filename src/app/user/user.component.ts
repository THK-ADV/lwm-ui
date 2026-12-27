import {toSignal} from '@angular/core/rxjs-interop'
import {Component, inject} from '@angular/core'
import {catchError, EMPTY, startWith, Subject, switchMap} from 'rxjs'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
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
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class UserComponent {
    private readonly service = inject(UserService)
    private readonly userSyncService = inject(UserSyncService)
    private readonly alertService = inject(AlertService)

    // A resource ignores reload() while it is loading, so a second sync could leave old data in the list.
    private readonly refresh = new Subject<void>()
    readonly users = toSignal(
        this.refresh.pipe(
            startWith(undefined),
            switchMap(() => this.service.getOverview().pipe(catchError(() => EMPTY)))
        ),
        {initialValue: []}
    )
    readonly columns: TableHeaderColumn[] = [
        {attr: 'lastname', title: 'Nachname'},
        {attr: 'firstname', title: 'Vorname'},
        {attr: 'campusId', title: 'CampusID'},
        {attr: 'email', title: 'Email'},
        {attr: 'enrollment', title: 'Studiengang'}
    ]

    // Must finish even if the view is closed.
    onSync = (user: UserOverview) => this.userSyncService.sync(user.id).subscribe(this.onUpdateSuccess)

    readonly tableContent = (user: UserOverview, attr: string): string => propertyOf(user, attr) ?? ''

    onUpdateSuccess = (res: UserSyncResult) => {
        this.refresh.next()
        this.alertService.reportSuccess(`Daten von ${formatUser(res.updated)} abgeglichen.`)
    }
}
