import {AsyncPipe} from '@angular/common'
import {Component, inject} from '@angular/core'
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms'
import {MatAutocomplete, MatAutocompleteTrigger} from '@angular/material/autocomplete'
import {MatButton} from '@angular/material/button'
import {MatOption} from '@angular/material/core'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogActions,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle
} from '@angular/material/dialog'
import {MatError, MatFormField, MatHint, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {catchError, map, of, shareReplay, startWith, switchMap, tap} from 'rxjs'
import {LabworkApplicationProtocol} from '../models/labwork.application.model'
import {LabworkAtom} from '../models/labwork.model'
import {Buddy, isBuddy, UserService} from '../services/user.service'
import {DIALOG_WIDTH} from '../shared-dialogs/dialog-constants'
import {FormInputOption} from '../shared-dialogs/forms/form.input.option'
import {formatUser} from '../utils/component.utils'
import {invalidChoiceKey} from '../utils/form.validator'
import {isUser} from '../utils/type.check.utils'

interface Partner {
    id: string
    campusId?: string
}

interface ExistingApplication {
    applicant?: Buddy
    friends: Partner[]
}

type ApplicationDialogData = {existing?: ExistingApplication} & (
    | {mode: 'self'; labwork: {id: string; label: string; degree: {id: string}}; applicantId: string}
    | {mode: 'staff'; labwork: LabworkAtom; admin: boolean}
)

@Component({
    selector: 'lwm-application-dialog',
    templateUrl: './application-dialog.component.html',
    imports: [
        MatDialogTitle,
        ReactiveFormsModule,
        MatDialogContent,
        MatFormField,
        MatLabel,
        MatInput,
        MatAutocompleteTrigger,
        MatAutocomplete,
        MatOption,
        MatError,
        MatHint,
        MatDialogActions,
        MatButton,
        AsyncPipe
    ]
})
export class ApplicationDialogComponent {
    private readonly ref = inject<MatDialogRef<ApplicationDialogComponent, LabworkApplicationProtocol>>(MatDialogRef)
    private readonly users = inject(UserService)
    readonly data = inject<ApplicationDialogData>(MAT_DIALOG_DATA)
    readonly existing = this.data.existing
    readonly self = this.data.mode === 'self'
    readonly title = this.self
        ? `${this.existing ? 'Bearbeitung der Anmeldung' : 'Anmeldung'} für ${this.data.labwork.label}`
        : this.existing
          ? 'Anmeldung bearbeiten'
          : 'Anmeldung erstellen'
    readonly submitTitle = this.existing ? 'Aktualisieren' : this.self ? 'Anmelden' : 'Erstellen'
    readonly form = new FormGroup({
        applicant: new FormControl<Partner | string>({
            value: this.existing?.applicant ?? '',
            disabled: this.self || !!this.existing
        }),
        friends1: new FormControl<Partner | string>(this.existing?.friends[0] ?? ''),
        friends2: new FormControl<Partner | string>(this.existing?.friends[1] ?? '')
    })

    private readonly options = this.loadOptions().pipe(
        tap(rows => {
            if (!this.self || !this.existing) return
            // A missing value is conclusive only after a successful response.
            for (const control of [this.form.controls.friends1, this.form.controls.friends2]) {
                const saved = control.value
                if (!saved || typeof saved === 'string' || rows.some(row => row.id === saved.id)) continue
                control.addValidators(field =>
                    field.value?.id === saved.id
                        ? {
                              [invalidChoiceKey]:
                                  'Dieser Partner ist nicht mehr verfügbar. Bitte entfernen oder neu auswählen.'
                          }
                        : null
                )
                control.markAsTouched()
                control.updateValueAndValidity({emitEvent: false})
            }
        }),
        catchError(() => of([])),
        shareReplay({bufferSize: 1, refCount: true})
    )
    readonly fields = [
        ...(this.self ? [] : [this.field('applicant', 'Student')]),
        this.field('friends1', 'Partnerwunsch 1 – CampusID (optional)'),
        this.field('friends2', 'Partnerwunsch 2 – CampusID (optional)')
    ]

    static open(dialog: MatDialog, data: ApplicationDialogData) {
        return dialog.open<ApplicationDialogComponent, ApplicationDialogData, LabworkApplicationProtocol>(
            ApplicationDialogComponent,
            {data, ...(data.mode === 'self' ? {minWidth: '600px'} : {width: DIALOG_WIDTH})}
        )
    }

    private loadOptions() {
        const degree = this.data.labwork.degree.id
        if (this.data.mode === 'self') {
            const {applicantId} = this.data
            return this.users
                .getBuddies(degree)
                .pipe(map(users => users.filter(u => u.id !== applicantId && isBuddy(u))))
        }
        return this.users.getAllRestricted(this.data.labwork.course.id, {
            status: ['student'],
            ...(this.data.admin ? {} : {degree})
        })
    }

    private field(name: keyof typeof this.form.controls, title: string) {
        const control = this.form.controls[name]
        const option = new FormInputOption<Partner>(
            name,
            invalidChoiceKey,
            name === 'applicant',
            user =>
                !this.self && isUser(user)
                    ? formatUser(user)
                    : isBuddy(user)
                      ? user.campusId
                      : 'Gespeicherter Partnerwunsch',
            this.options,
            name === 'applicant' ? 200 : 0,
            rows => {
                const value = control.value
                if (name === 'applicant' || !value || typeof value === 'string') return undefined
                return rows.find(user => user.id === value.id)
            }
        )
        control.setValidators(option.validator)
        control.updateValueAndValidity()
        option.onInit(this.form)
        const data = this.data
        const hint = control.valueChanges.pipe(
            switchMap(user => {
                if (data.mode !== 'self' || !control.dirty || !isBuddy(user)) return of(null)
                return this.users.buddy(data.labwork.id, data.applicantId, user.campusId).pipe(
                    map(result => result.message),
                    startWith(null),
                    catchError(() => of(null))
                )
            })
        )
        return {name, title, option, hint}
    }

    onSubmit() {
        if (!this.form.valid) return
        const {applicant, friends1, friends2} = this.form.getRawValue()
        const id =
            this.data.mode === 'self'
                ? this.data.applicantId
                : applicant && typeof applicant !== 'string' && applicant.id
        if (id)
            this.ref.close({
                applicant: id,
                labwork: this.data.labwork.id,
                friends: [friends1, friends2].flatMap(user => (user && typeof user !== 'string' ? [user.id] : []))
            })
    }

    cancel() {
        this.ref.close()
    }
}
