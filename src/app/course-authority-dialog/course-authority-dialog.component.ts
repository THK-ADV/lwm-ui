import {UserContext} from '../security/user-context'
import {Component, DestroyRef, computed, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose
} from '@angular/material/dialog'
import {
    MatTable,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow
} from '@angular/material/table'
import {CourseAtom} from '../models/course.model'
import {AuthorityService} from '../services/authority.service'
import {UserService} from '../services/user.service'
import {RoleService} from '../services/role.service'
import {AlertService} from '../services/alert.service'
import {AuthorityAtom} from '../models/authority.model'
import {User} from '../models/user.model'
import {Role, UserRole} from '../models/role.model'
import {invalidChoiceKey} from '../utils/form.validator'
import {count} from '../utils/functions'
import {formatUser} from '../utils/component.utils'
import {FormInputOption} from '../shared-dialogs/forms/form.input.option'
import {isRole, isUser} from '../utils/type.check.utils'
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
    imports: [
        MatDialogTitle,
        MatDialogContent,
        MatCard,
        ReactiveFormsModule,
        MatCardContent,
        MatFormField,
        MatLabel,
        MatInput,
        MatAutocompleteTrigger,
        MatAutocomplete,
        MatOption,
        MatError,
        MatCardActions,
        MatButton,
        MatTable,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatCellDef,
        MatCell,
        MatTooltip,
        MatIcon,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow,
        MatDialogActions,
        MatDialogClose,
        AsyncPipe
    ]
})
export class CourseAuthorityUpdateDialogComponent {
    private readonly course = inject<CourseAtom>(MAT_DIALOG_DATA)
    private readonly context = inject(UserContext)
    private readonly authorityService = inject(AuthorityService)
    private readonly alertService = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    readonly title = this.course.abbreviation
    readonly displayedColumns = ['user', 'role', 'action']
    readonly display = (option: User | Role) => (isUser(option) ? formatUser(option) : option.label)
    readonly authorities = signal<AuthorityAtom[]>([])
    readonly studentCount = computed(() =>
        count(this.authorities(), auth => auth.role.label === UserRole.courseAssistant)
    )
    readonly employeeCount = computed(() => this.authorities().length - this.studentCount())

    private readonly user = new FormInputOption<User | Role>(
        'user',
        invalidChoiceKey,
        true,
        this.display,
        inject(UserService).getAllRestricted(this.course.id)
    )
    private readonly role = new FormInputOption<User | Role>(
        'role',
        invalidChoiceKey,
        true,
        this.display,
        inject(RoleService).courseRelatedRoles(this.course.id)
    )
    readonly inputs = [
        {label: 'Nutzer', data: this.user},
        {label: 'Rolle', data: this.role}
    ]
    readonly authGroup = new FormGroup({
        user: new FormControl<User | string>('', {nonNullable: true, validators: this.user.validator}),
        role: new FormControl<Role | string>('', {nonNullable: true, validators: this.role.validator})
    })

    static instance(dialog: MatDialog, course: CourseAtom): MatDialogRef<CourseAuthorityUpdateDialogComponent> {
        return dialog.open(CourseAuthorityUpdateDialogComponent, {data: course})
    }

    constructor() {
        this.user.onInit(this.authGroup)
        this.role.onInit(this.authGroup)
        this.authorityService
            .getAuthoritiesForCourse(this.course.id)
            .pipe(takeUntilDestroyed())
            .subscribe(auths =>
                this.authorities.set([...auths].sort((a, b) => a.user.lastname.localeCompare(b.user.lastname)))
            )
    }

    addAuthority() {
        const {user, role} = this.authGroup.getRawValue()
        if (!isUser(user) || !isRole(role)) return

        const body = {user: user.id, role: role.id}
        this.authorityService
            .create(this.course.id, body)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(auth => {
                this.context.updateRole(auth)
                this.authorities.update(auths => [...auths, auth])
                this.alertService.reportSuccess('created: ' + JSON.stringify(auth))
                this.authGroup.reset()
            })
    }

    onDelete(auth: AuthorityAtom) {
        this.authorityService
            .delete(this.course.id, auth.id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.context.updateRole(auth, true)
                this.authorities.update(auths => auths.filter(a => a.id !== auth.id))
                this.alertService.reportSuccess('deleted: ' + JSON.stringify(auth))
            })
    }
}
