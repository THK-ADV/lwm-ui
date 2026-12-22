import {Component, DestroyRef, inject, input, output} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {CourseAtom} from '../models/course.model'
import {MatDialog} from '@angular/material/dialog'
import {getInitials} from '../utils/component.utils'
import {UserService} from '../services/user.service'
import {CourseService} from '../services/course.service'
import {CourseAuthorityUpdateDialogComponent} from '../course-authority-dialog/course-authority-dialog.component'
import {courseForm} from '../course/course-form'
import {openCrudDialog} from '../abstract-crud/crud-form'
import {MatButton} from '@angular/material/button'
import {UserContext} from '../security/user-context'

@Component({
    selector: 'lwm-course-detail',
    templateUrl: './course-detail.component.html',
    styleUrls: ['./course-detail.component.scss'],
    imports: [MatButton]
})
export class CourseDetailComponent {
    private readonly dialog = inject(MatDialog)
    private readonly form = courseForm(inject(CourseService), inject(UserService), inject(UserContext))
    private readonly destroyRef = inject(DestroyRef)

    readonly course = input.required<Readonly<CourseAtom>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly courseUpdateEmitter = output<Readonly<CourseAtom>>()

    getInitials_(): string {
        return getInitials(this.course().lecturer)
    }

    editAuthorities() {
        CourseAuthorityUpdateDialogComponent.instance(this.dialog, this.course())
    }

    onEdit() {
        const save = openCrudDialog(this.dialog, this.form, this.course())
        save.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(course => this.courseUpdateEmitter.emit(course))
    }
}
