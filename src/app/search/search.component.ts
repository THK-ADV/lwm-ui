import {AuthorityAtom} from '../models/authority.model'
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

    readonly authorities = input.required<AuthorityAtom[]>()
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
    // The URL uses one course, but the result covers every course of the current user.
    private readonly scope = computed(
        () => {
            const roles = this.authorities()
            const grants = roles.map(a => [a.course?.id ?? '', a.role.label].join(':')).sort()
            const course = roles.find(a => a.course)?.course?.id
            if (!course) return undefined
            return {
                course,
                key: [roles[0]?.user.id, ...grants].join('|')
            }
        },
        {equal: (a, b) => a?.key === b?.key}
    )
    private readonly students = rxResource({
        params: () => (this.used() ? this.scope() : undefined),
        stream: ({params}) => this.userService.allStudentsRestricted(params.course)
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
