import {Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {CourseAtom} from '../models/course.model'
import {AuthorityService} from '../services/authority.service'
import {UserService} from '../services/user.service'
import {RoleService} from '../services/role.service'
import {AlertService} from '../services/alert.service'
import {AuthorityAtom, AuthorityProtocol} from '../models/authority.model'
import {User} from '../models/user.model'
import {Role, UserRole} from '../models/role.model'
import {invalidChoiceKey} from '../utils/form.validator'
import {count, subscribe} from '../utils/functions'
import {addToDataSource, removeFromDataSource} from '../shared-dialogs/dataSource.update'
import {emptyAuthorityProtocol, formatUser} from '../utils/component.utils'
import {FormInputOption} from '../shared-dialogs/forms/form.input.option'
import {FormInput} from '../shared-dialogs/forms/form.input'
import {isRole, isUser} from '../utils/type.check.utils'
import {foreachOption, isOption, resetControl} from '../utils/form-control-utils'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {AsyncPipe} from '@angular/common'
import {MatIcon} from '@angular/material/icon'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'
import {MatOption} from '@angular/material/core'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatError} from '@angular/material/form-field'
import {MatCard, MatCardContent, MatCardActions} from '@angular/material/card'

@Component({
    selector: 'lwm-course-authority-dialog',
    templateUrl: './course-authority-dialog.component.html',
    styleUrls: ['./course-authority-dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatDialogTitle, MatDialogContent, MatCard, ReactiveFormsModule, MatCardContent, MatFormField, MatLabel, MatInput, MatAutocompleteTrigger, MatAutocomplete, MatOption, MatError, MatCardActions, MatButton, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatTooltip, MatIcon, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, MatDialogActions, AsyncPipe]
})
export class CourseAuthorityUpdateDialogComponent implements OnInit, OnDestroy {
    private dialogRef = inject<MatDialogRef<CourseAuthorityUpdateDialogComponent>>(MatDialogRef)
    private course = inject<CourseAtom>(MAT_DIALOG_DATA)
    private authorityService = inject(AuthorityService)
    private userService = inject(UserService)
    private roleService = inject(RoleService)
    private alertService = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    readonly displayedColumns: string[]
    readonly columns: TableHeaderColumn[]

    readonly dataSource = new MatTableDataSource<AuthorityAtom>()

    // mirrors dataSource.data, because the template derives its own state (empty, counts) from it
    private readonly authorities = signal<AuthorityAtom[]>([])

    readonly authGroup: FormGroup
    inputs: FormInput<FormInputOption<any>>[]

    constructor() {
        this.displayedColumns = ['user', 'role', 'action']
        this.columns = [{attr: 'user', title: 'Nutzer'}, {attr: 'role', title: 'Rolle'}]

        this.authGroup = new FormGroup({})
        this.inputs = []
    }

    static instance(dialog: MatDialog, course: CourseAtom): MatDialogRef<CourseAuthorityUpdateDialogComponent> {
        return dialog.open(CourseAuthorityUpdateDialogComponent, {
            data: course
        })
    }

    ngOnInit() {
        this.setupAuthorities()
        const roleOption = this.roleFormInput()
        const userOption = this.userFormInput()

        this.inputs = [userOption, roleOption]
        this.setupFormControls()
    }

    private userFormInput = (): FormInput<FormInputOption<User>> => {
        const fcn = 'userControl'
        return {
            formControlName: fcn,
            displayTitle: 'Nutzer',
            isDisabled: false,
            data: new FormInputOption<User>(
                fcn,
                invalidChoiceKey,
                true,
                formatUser,
                this.userService.getAllRestricted(this.course.id)
            )
        }
    }

    private roleFormInput = (): FormInput<FormInputOption<Role>> => {
        const fcn = 'roleControl'
        return {
            formControlName: fcn,
            displayTitle: 'Rolle',
            isDisabled: false,
            data: new FormInputOption<Role>(
                fcn,
                invalidChoiceKey,
                true,
                r => r.label,
                this.roleService.courseRelatedRoles(this.course.id) // TODO routes for roles are now restricted
            )
        }
    }

    private setupAuthorities = () => {
        subscribe(
            this.authorityService.getAuthoritiesForCourse(this.course.id).pipe(takeUntilDestroyed(this.destroyRef)),
            auths => {
                this.dataSource.data = [...auths].sort((lhs, rhs) => lhs.user.lastname.localeCompare(rhs.user.lastname))
                this.syncAuthorities()
            }
        )
    }

    private setupFormControls = () => {
        foreachOption(this.inputs, o => {
            const fc = new FormControl(o.value, o.validator)
            this.authGroup.addControl(o.controlName, fc)

            o.onInit(this.authGroup)
        })
    }

    ngOnDestroy(): void {
        foreachOption(this.inputs, o => o.onDestroy())
    }

    onCancel = (): void => {
        this.dialogRef.close()
    }

    addAuthority = () => {
        if (!this.authGroup.valid) {
            return
        }

        const protocol = emptyAuthorityProtocol()
        protocol.course = this.course.id

        this.inputs.reduce((p, input) => {
            if (isOption(input.data)) {
                if (isRole(input.data.control.value)) {
                    p.role = input.data.control.value.id
                } else if (isUser(input.data.control.value)) {
                    p.user = input.data.control.value.id
                }
            }

            return p
        }, protocol)

        this.createAuthority(protocol)
    }

    private createAuthority = (auth: AuthorityProtocol) => {
        subscribe(
            this.authorityService.create(this.course.id, auth).pipe(takeUntilDestroyed(this.destroyRef)),
            this.afterCreate.bind(this)
        )
    }

    private afterCreate = (auth: AuthorityAtom) => {
        addToDataSource(this.dataSource, this.alertService)(auth)
        this.syncAuthorities()
        foreachOption(this.inputs, o => resetControl(o.control))
    }

    onDelete = (auth: AuthorityAtom) => {
        subscribe(
            this.authorityService.delete(this.course.id, auth.id).pipe(takeUntilDestroyed(this.destroyRef)),
            _ => this.afterDelete(auth)
        )
    }

    private afterDelete = (auth: AuthorityAtom) => {
        removeFromDataSource(this.dataSource, this.alertService)(a => a.id === auth.id)
        this.syncAuthorities()
    }

    private syncAuthorities = () => {
        this.authorities.set(this.dataSource.data)
    }

    headerTitle = (): string => `${this.course.abbreviation}`

    readonly emptyData = computed(() => this.authorities().length === 0)

    private fold = (attr: string, auth: AuthorityAtom, mapUser: (user: User) => string, mapRole: (role: Role) => string): string => {
        switch (attr) {
            case 'user':
                return mapUser(auth.user)
            case 'role':
                return mapRole(auth.role)
            default:
                return '???'
        }
    }

    prepareTableContent = (auth: AuthorityAtom, attr: string): string =>
        this.fold(
            attr,
            auth,
            user => formatUser(user),
            role => role.label
        )

    readonly employeeCount = computed(() =>
        count(this.authorities(), auth => auth.role.label !== UserRole.courseAssistant)
    )

    readonly studentCount = computed(() =>
        count(this.authorities(), auth => auth.role.label === UserRole.courseAssistant)
    )
}
