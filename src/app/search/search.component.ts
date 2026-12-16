import {Component, computed, inject, input, signal} from '@angular/core'
import {rxResource, toSignal} from '@angular/core/rxjs-interop'
import {FormControl, ReactiveFormsModule} from '@angular/forms'
import {Router} from '@angular/router'
import {UserService} from '../services/user.service'
import {formatUser} from '../utils/component.utils'
import {User} from '../models/user.model'
import {HighlightPipe} from '../pipe/highlight.pipe'
import {MatOption} from '@angular/material/core'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatInput} from '@angular/material/input'

@Component({
    selector: 'lwm-search',
    templateUrl: './search.component.html',
    styleUrls: ['./search.component.scss'],
    imports: [ReactiveFormsModule, MatInput, MatAutocompleteTrigger, MatAutocomplete, MatOption, HighlightPipe]
})
export class SearchComponent {
    private readonly userService = inject(UserService)
    private readonly router = inject(Router)

    readonly courseId = input.required<string>()
    readonly userControl = new FormControl<User | string>('', {nonNullable: true})
    readonly displayFn = (user: User | null) => (user ? formatUser(user) : '')
    readonly limit = 50

    private readonly value = toSignal(this.userControl.valueChanges)
    readonly query = computed(() => {
        const value = this.value()
        return typeof value === 'string' ? value.trim().toLowerCase() : ''
    })

    // The search is part of every page, but the list of all students is large and rarely needed.
    readonly used = signal(false)
    private readonly students = rxResource({
        params: () => (this.used() ? this.courseId() : undefined),
        stream: ({params}) => this.userService.allStudentsRestricted(params)
    })

    private readonly index = computed(() => {
        if (!this.students.hasValue()) return []

        return [...this.students.value()]
            .sort((a, b) => a.lastname.localeCompare(b.lastname) || a.firstname.localeCompare(b.firstname))
            .map(user => {
                const label = formatUser(user)
                return {user, label, search: label.toLowerCase()}
            })
    })

    readonly matches = computed(() => {
        const query = this.query()
        return query ? this.index().filter(item => item.search.includes(query)) : this.index()
    })

    readonly suggestions = computed(() => this.matches().slice(0, this.limit))

    async userSelected(student: User) {
        if (await this.router.navigate(['students', student.id])) {
            this.userControl.reset()
        }
    }
}
