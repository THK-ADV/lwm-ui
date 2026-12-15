import {toSignal} from '@angular/core/rxjs-interop'
import {Component, inject} from '@angular/core'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {catchError, EMPTY, startWith, Subject, switchMap} from 'rxjs'
import {Employee, Lecturer, StudentAtom, User} from '../models/user.model'
import {UserService} from '../services/user.service'
import {isStudentAtom} from '../utils/type.check.utils'
import {UserSyncResult, UserSyncService} from '../services/user-sync.service'
import {AlertService} from '../services/alert.service'
import {AbstractTableComponent} from '../abstract-table/abstract-table.component'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {propertyOf} from '../utils/functions'

type UserModel = StudentAtom | Employee | Lecturer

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
    readonly users = toSignal(this.refresh.pipe(
        startWith(undefined),
        switchMap(() => this.service.getAllAtomic().pipe(catchError(() => EMPTY)))
    ), {initialValue: []})
    columns: TableHeaderColumn[]

    constructor() {
        this.columns = [
            {attr: 'lastname', title: 'Nachname'},
            {attr: 'firstname', title: 'Vorname'},
            {attr: 'systemId', title: 'GMID'},
            {attr: 'email', title: 'Email'},
            {attr: 'enrollment', title: 'Studiengang'},
        ]
    }

    // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
    onEdit = (user: UserModel) =>
        this.userSyncService.sync(user.id).subscribe(this.onUpdateSuccess)

    tableContent = (model: Readonly<User>, attr: string): string => {
        switch (attr) {
            case 'enrollment':
                return isStudentAtom(model) ? model.enrollment.label : ''
            default:
                return propertyOf(model, attr)
        }
    }

    onUpdateSuccess = (res: UserSyncResult) => {
        this.refresh.next()

        const html =
            '<p>sync successful</p>' +
            '<p>' +
            '<span>previous:</span>' +
            '<span>' + JSON.stringify(res.previous) + '</span>' +
            '</p > ' +
            '<p>' +
            '<span>updated:</span>' +
            '<span>' + JSON.stringify(res.updated) + '</span>' +
            '</p > '

        this.alertService.reportAlert({
            type: 'success',
            body: {
                kind: 'html',
                value: html
            }
        })
    }
}
