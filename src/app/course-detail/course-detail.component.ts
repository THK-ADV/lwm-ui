import {Component, DestroyRef, inject, input, output, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {CourseAtom} from '../models/course.model'
import {MatDialog} from '@angular/material/dialog'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../shared-dialogs/dialog.mode'
import {FormPayload} from '../shared-dialogs/create-update/create-update-dialog.component'
import {emptyCourseProtocol, fullCourseFormInputData, getInitials} from '../utils/component.utils'
import {UserService} from '../services/user.service'
import {subscribe} from '../utils/functions'
import {CourseProtocol, CourseService} from '../services/course.service'
import {AlertService} from '../services/alert.service'
import {CourseAuthorityUpdateDialogComponent} from '../course-authority-dialog/course-authority-dialog.component'
import {withCreateProtocol} from '../models/protocol.model'
import {openDialogFromPayload} from '../shared-dialogs/dialog-open-combinator'
import {MatButton} from '@angular/material/button'

@Component({
    selector: 'lwm-course-detail',
    templateUrl: './course-detail.component.html',
    styleUrls: ['./course-detail.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatButton]
})
export class CourseDetailComponent {
    private readonly dialog = inject(MatDialog)
    private readonly userService = inject(UserService)
    private readonly courseService = inject(CourseService)
    private readonly alertService = inject(AlertService)
    private readonly destroyRef = inject(DestroyRef)

    readonly course = input.required<Readonly<CourseAtom>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly courseUpdateEmitter = output<Readonly<CourseAtom>>()

    getInitials_(): string {
        return getInitials(this.course().lecturer)
    }

    editAuthorites() {
        const dialogRef = CourseAuthorityUpdateDialogComponent.instance(this.dialog, this.course())
    }

    onEdit() {
        const inputData = fullCourseFormInputData(this.userService)(this.course(), true)
        const mode = DialogMode.edit

        const payload: FormPayload<CourseProtocol> = {
            headerTitle: dialogTitle(mode, 'Modul'),
            submitTitle: dialogSubmitTitle(mode),
            data: inputData,
            makeProtocol: data => { // TODO maybe we should merge withCreateProtocol with makeProtocol and give the user the chance to catch up with disabled updates. since they are always used together. don't they?
                return withCreateProtocol(data, emptyCourseProtocol(), p => {
                    p.lecturer = this.course().lecturer.id
                    p.label = this.course().label
                })
            }
        }

        const dialog$ = openDialogFromPayload(
            this.dialog,
            payload,
            p => this.courseService.update(p, this.course().id)
        )

        subscribe(dialog$.pipe(takeUntilDestroyed(this.destroyRef)), c => this.courseUpdateEmitter.emit(c))
    }
}
