import {Component, DestroyRef, OnInit, WritableSignal, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {MatOptionSelectionChange, MatOption} from '@angular/material/core'
import {LabworkAtom} from '../../models/labwork.model'
import {FormControl, FormGroup, ReactiveFormsModule, FormsModule} from '@angular/forms'
import {FormInput} from '../../shared-dialogs/forms/form.input'
import {FormInputOption} from '../../shared-dialogs/forms/form.input.option'
import {User} from '../../models/user.model'
import {invalidChoiceKey} from '../../utils/form.validator'
import {Buddy, BuddyResult, isBuddy, UserService} from '../../services/user.service'
import {LabworkApplicationAtom, LabworkApplicationProtocol} from '../../models/labwork.application.model'
import {isOption} from '../../utils/form-control-utils'
import {isUser} from '../../utils/type.check.utils'
import {subscribe} from '../../utils/functions'
import {AsyncPipe} from '@angular/common'
import {MatButton} from '@angular/material/button'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatError, MatHint} from '@angular/material/form-field'

@Component({
    selector: 'lwm-student-create-application',
    templateUrl: './student-create-application.component.html',
    styleUrls: ['./student-create-application.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatDialogTitle, ReactiveFormsModule, FormsModule, MatDialogContent, MatFormField, MatLabel, MatInput, MatAutocompleteTrigger, MatAutocomplete, MatOption, MatError, MatHint, MatDialogActions, MatButton, AsyncPipe]
})
export class StudentCreateApplicationComponent implements OnInit {
    private dialogRef = inject<MatDialogRef<StudentCreateApplicationComponent, LabworkApplicationProtocol>>(MatDialogRef)
    private readonly userService = inject(UserService)
    private readonly destroyRef = inject(DestroyRef)
    payload = inject<[LabworkAtom, LabworkApplicationAtom, string]>(MAT_DIALOG_DATA)

    formGroup: FormGroup
    optionControls: { input: FormInput, hint: WritableSignal<string | undefined> }[]

    static instance(
        dialog: MatDialog,
        labwork: LabworkAtom,
        applicantId: string,
        app: LabworkApplicationAtom | undefined
    ): MatDialogRef<StudentCreateApplicationComponent, LabworkApplicationProtocol> {
        return dialog.open<StudentCreateApplicationComponent, any, LabworkApplicationProtocol>(StudentCreateApplicationComponent, {
            minWidth: '600px',
            data: [labwork, app, applicantId]
        })
    }

    constructor() {
        this.formGroup = new FormGroup({})
        this.optionControls = []
    }

    ngOnInit(): void {
        this.optionControls = this.inputData().map(i => ({input: i, hint: signal<string | undefined>(undefined)}))
        this.optionControls.forEach(d => {
            const fc = new FormControl(d.input.data.value, d.input.data.validator)
            this.formGroup.addControl(d.input.formControlName, fc)

            if (isOption(d.input.data)) {
                d.input.data.onInit(this.formGroup)
            }
        })

    }

    optionControl = (input: FormInput): FormInputOption<User> | undefined =>
        isOption(input.data) ? input.data : undefined

    headerTitle = () => {
        const labworkLabel = this.labwork().label
        return this.isEditDialog() ?
            `Bearbeitung der Anmeldung für ${labworkLabel}` :
            `Anmeldung für ${labworkLabel}`
    }

    buttonTitle = () =>
        this.isEditDialog() ? 'Aktualisieren' : 'Anmelden'

    isEditDialog = () =>
        this.existingApplication() !== undefined

    onSubmit = () => {
        if (!this.formGroup.valid) {
            return
        }
        this.dialogRef.close({
            applicant: this.applicantId(),
            labwork: this.labwork().id,
            friends: this.extractFriends()
        })
    }

    onCancel = () =>
        this.dialogRef.close()

    private extractFriends = () => {
        const users: string[] = []
        this.optionControls.forEach(c => {
            const user = this.formGroup.controls[c.input.formControlName].value
            if (isBuddy(user)) {
                users.push(user.id)
            }
        })
        return users
    }

    private labwork = (): LabworkAtom =>
        this.payload[0]

    private existingApplication = (): LabworkApplicationAtom | undefined =>
        this.payload[1]

    private applicantId = (): string =>
        this.payload[2]

    // TODO reuse instead of copy
    inputData = (): FormInput[] => {
        const fellowStudents$ =
            this.userService.getBuddies(this.labwork().degree.id)

        const friendFormInputAt = (i: 0 | 1) => {
            const controlName = i === 0 ? 'friends1' : 'friends2'
            const app = this.existingApplication()
            const showBuddy = (b: Buddy) => b.systemId

            if (app && app.friends.length >= i + 1) {
                return new FormInputOption<Buddy>(
                    controlName,
                    invalidChoiceKey,
                    false,
                    showBuddy,
                    fellowStudents$,
                    0,
                    opts => opts.find((systemId) => systemId.id === app.friends[i].id)
                )
            } else {
                return new FormInputOption<Buddy>(
                    controlName,
                    invalidChoiceKey,
                    false,
                    showBuddy,
                    fellowStudents$,
                    0
                )
            }
        }

        return [
            {
                formControlName: 'friends1',
                displayTitle: 'Partnerwunsch 1 (Optional)',
                isDisabled: false,
                data: friendFormInputAt(0)
            },
            {
                formControlName: 'friends2',
                displayTitle: 'Partnerwunsch 2 (Optional)',
                isDisabled: false,
                data: friendFormInputAt(1)
            }
        ]
    }

    onSelectionChange = (c: MatOptionSelectionChange, input: { input: FormInput, hint: WritableSignal<string | undefined> }) => {
        const user = c.source.value
        if (!(c.isUserInput && isUser(user))) {
            return
        }

        const updateHint = (res: BuddyResult) => {
            input.hint.set(res.message)
        }

        subscribe(
            this.userService.buddy(this.labwork().id, this.applicantId(), user.systemId).pipe(takeUntilDestroyed(this.destroyRef)),
            updateHint
        )
    }
}
