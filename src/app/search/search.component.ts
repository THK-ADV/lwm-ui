import {Component, DestroyRef, OnInit, inject, input, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {FormControl, ReactiveFormsModule, FormsModule} from '@angular/forms'
import {UserService} from '../services/user.service'
import {formatUser} from '../utils/component.utils'
import {User} from '../models/user.model'
import {AuthorityAtom} from '../models/authority.model'
import {Router} from '@angular/router'
import {Observable} from 'rxjs'
import {debounceTime, map, startWith} from 'rxjs/operators'
import {subscribe} from '../utils/functions'
import {resetControl} from '../utils/form-control-utils'
import {HighlightPipe} from '../pipe/highlight.pipe'
import {AsyncPipe} from '@angular/common'
import {MatOption} from '@angular/material/core'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatInput} from '@angular/material/input'

@Component({
    selector: 'lwm-search',
    templateUrl: './search.component.html',
    styleUrls: ['./search.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ReactiveFormsModule, FormsModule, MatInput, MatAutocompleteTrigger, MatAutocomplete, MatOption, AsyncPipe, HighlightPipe]
})
export class SearchComponent implements OnInit {
    private readonly userService = inject(UserService)
    private readonly router = inject(Router)
    private readonly destroyRef = inject(DestroyRef)

    readonly auths = input.required<AuthorityAtom[]>()

    users: User[] = []
    userControl = new FormControl()
    readonly filteredUser = signal<Observable<User[]> | undefined>(undefined)
    readonly toHighlight = signal('')

    ngOnInit() {
        const course = this.auths()[0].course
        if (course) {
            subscribe(this.userService.allStudentsRestricted(course.id).pipe(takeUntilDestroyed(this.destroyRef)), users => {
                users = users.sort((a, b) => a.lastname.localeCompare(b.lastname) || a.firstname.localeCompare(b.firstname))

                this.users = users

                this.filteredUser.set(this.userControl.valueChanges.pipe(
                    debounceTime(300),
                    startWith(''),
                    map(value => typeof value === 'string' ? value : this.display(value)),
                    map(value => value ? this.filter(value) : this.users.slice())
                ))
            })
        }
    }

    userSelected = (student: User) => {
        this.router.navigate(['students', student.id])
            .then(a => a && resetControl(this.userControl))
            .catch(error => console.log(error))
    }

    displayFn = (user?: User): string | undefined =>
        user && this.display(user)

    private display = (user: User) =>
        formatUser(user)

    private filter = (input: string): User[] => {
        input = input.toLowerCase()
        this.toHighlight.set(input)
        return this.users.filter(t => this.display(t).toLowerCase().indexOf(input) >= 0)
    }
}
