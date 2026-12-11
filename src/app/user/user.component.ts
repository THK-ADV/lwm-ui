import {Component, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {Observable} from 'rxjs'
import {Employee, Lecturer, StudentAtom, User} from '../models/user.model'
import {UserService} from '../services/user.service'
import {isStudentAtom} from '../utils/type.check.utils'
import {MatTableDataSource} from '@angular/material/table'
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
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, AbstractTableComponent]
})
export class UserComponent {
    private readonly service = inject(UserService)
    private readonly userSyncService = inject(UserSyncService)
    private readonly alertService = inject(AlertService)

    readonly users$ = signal<Observable<UserModel[]>>(this.service.getAllAtomic())
    dataSource!: MatTableDataSource<UserModel>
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

    initDataSource = (ds: MatTableDataSource<UserModel>) =>
        this.dataSource = ds

    tableContent = (model: Readonly<User>, attr: string): string => {
        switch (attr) {
            case 'enrollment':
                return isStudentAtom(model) ? model.enrollment.label : ''
            default:
                return propertyOf(model, attr)
        }
    }

    onUpdateSuccess = (res: UserSyncResult) => {
        this.users$.set(this.service.getAllAtomic())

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
