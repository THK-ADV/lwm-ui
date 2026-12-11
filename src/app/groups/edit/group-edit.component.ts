import {Component, DestroyRef, OnDestroy, OnInit, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {AbstractControl, FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms'
import {MatDialog} from '@angular/material/dialog'
import {MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow} from '@angular/material/table'
import {GroupAtom} from '../../models/group.model'
import {EMPTY, Observable, of, zip} from 'rxjs'
import {User} from '../../models/user.model'
import {FormInputOption} from '../../shared-dialogs/forms/form.input.option'
import {exists, partition, subscribe, propertyOf} from '../../utils/functions'
import {FormInput} from '../../shared-dialogs/forms/form.input'
import {map, switchMap, tap} from 'rxjs/operators'
import {createAction, deleteAction, fireAction, honorAction, LWMAction, swapAction} from '../../table-action-button/lwm-actions'
import {TableHeaderColumn} from '../../abstract-crud/abstract-crud.component'
import {ActivatedRoute} from '@angular/router'
import {GroupService} from '../../services/group.service'
import {UserService} from '../../services/user.service'
import {invalidChoiceKey} from '../../utils/form.validator'
import {formatUser} from '../../utils/component.utils'
import {
    ExplicitEvaluationKind,
    GroupDeletionResult,
    GroupInsertionResult,
    GroupMovementResult,
    LwmService
} from '../../services/lwm.service'
import {addToDataSource, removeFromDataSource} from '../../shared-dialogs/dataSource.update'
import {resetControl} from '../../utils/form-control-utils'
import {AlertService} from '../../services/alert.service'
import {ConfirmationResult, ConfirmDialogComponent} from '../../shared-dialogs/confirm-dialog/confirm-dialog.component'
import {openDialog} from '../../shared-dialogs/dialog-open-combinator'
import {AsyncPipe} from '@angular/common'
import {MatOption} from '@angular/material/core'
import {MatAutocompleteTrigger, MatAutocomplete} from '@angular/material/autocomplete'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatError} from '@angular/material/form-field'
import {MatCard, MatCardContent, MatCardActions} from '@angular/material/card'
import {MatIcon} from '@angular/material/icon'
import {MatMenuTrigger, MatMenu, MatMenuContent, MatMenuItem} from '@angular/material/menu'
import {MatTooltip} from '@angular/material/tooltip'
import {MatButton} from '@angular/material/button'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-group-edit',
    templateUrl: './group-edit.component.html',
    styleUrls: ['./group-edit.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatButton, MatTooltip, MatMenuTrigger, MatIcon, MatMenu, MatMenuContent, MatMenuItem, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, MatCard, MatCardContent, ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatAutocompleteTrigger, MatAutocomplete, MatOption, MatError, MatCardActions, AsyncPipe]
})
export class GroupEditComponent implements OnInit, OnDestroy { // TODO apply assignment index changes
    private readonly route = inject(ActivatedRoute)
    private readonly groupService = inject(GroupService)
    private readonly userService = inject(UserService)
    private readonly lwmService = inject(LwmService)
    private readonly alertService = inject(AlertService)
    private readonly dialog = inject(MatDialog)
    private readonly destroyRef = inject(DestroyRef)

    // UI

    dataSource: MatTableDataSource<User>
    readonly title = signal<string | undefined>(undefined)

    readonly displayedColumns: string[]
    readonly columns: TableHeaderColumn[]

    readonly addAction: LWMAction
    readonly deleteAction: LWMAction
    readonly swapAction: LWMAction
    readonly fireAction: LWMAction
    readonly honorAction: LWMAction

    readonly addStudentFormGroup: FormGroup
    readonly addStudentForm = signal<FormInput | undefined>(undefined)
    readonly studentOption = signal<FormInputOption<User> | undefined>(undefined)

    // Data

    labworkId!: string
    courseId!: string
    groupLabel!: string
    groupId!: string
    readonly otherGroups = signal<GroupAtom[]>([])
    fellowStudents$!: Observable<User[]>

    constructor() {
        this.dataSource = new MatTableDataSource()
        this.columns = [
            {attr: 'index', title: '#'},
            {attr: 'name', title: 'Name, Vorname'},
            {attr: 'systemId', title: 'GMID'}
        ]
        this.displayedColumns = this.columns.map(c => c.attr).concat('action')
        this.deleteAction = deleteAction()
        this.swapAction = swapAction()
        this.addAction = createAction()
        this.fireAction = fireAction()
        this.honorAction = honorAction()
        this.addStudentFormGroup = new FormGroup({})
    }


    ngOnInit() {
        subscribe(this.fetchGroupsAndStudents().pipe(takeUntilDestroyed(this.destroyRef)), this.updateUI)
    }

    private fetchGroupsAndStudents = (): Observable<[GroupAtom[], string]> =>
        this.route.paramMap.pipe(
            switchMap(params => {
                const cid = params.get('cid')
                const lid = params.get('lid')
                const gid = params.get('gid')

                return cid && lid && gid &&
                    zip(
                        this.groupService.getAllWithFilter(cid, lid),
                        of(gid)
                    ) || EMPTY
            })
        )

    private updateUI = (data: [GroupAtom[], string]) => {
        const allGroups = this.setupGroups(data)
        this.setupStudents(allGroups)
        this.updateTitle()
    }

    private updateTitle = () => {
        this.title.set(`Gruppe ${this.groupLabel} (${this.dataSource.data.length} Mitglieder) bearbeiten`)
    }

    private setupGroups = (data: [GroupAtom[], string]) => {
        const allGroups = data[0]
        const selectedGroupId = data[1]

        const [selectedGroup, otherGroups] = partition(allGroups, g => g.id === selectedGroupId)
        this.groupId = selectedGroup[0].id
        this.labworkId = selectedGroup[0].labwork.id
        this.courseId = selectedGroup[0].labwork.course
        this.groupLabel = selectedGroup[0].label
        this.dataSource.data = selectedGroup[0].members
            .sort((a, b) => a.lastname.localeCompare(b.lastname))

        this.otherGroups.set(otherGroups
            .sort((a, b) => a.label.localeCompare(b.label)))
        return allGroups
    }

    private setupStudents = (allGroups: GroupAtom[]) => {
        const setupStudentFormGroup = () => {
            const addStudentFcName = 'member'
            const studentOption = new FormInputOption<User>(
                addStudentFcName,
                invalidChoiceKey,
                true,
                formatUser,
                this.fellowStudents$
            )
            const addStudentForm: FormInput = {
                formControlName: addStudentFcName,
                displayTitle: 'Student hinzufügen',
                isDisabled: false,
                data: studentOption
            }
            this.addStudentFormGroup.addControl(
                addStudentForm.formControlName,
                new FormControl(addStudentForm.data.value, addStudentForm.data.validator)
            )

            studentOption.onInit(this.addStudentFormGroup)

            this.studentOption.set(studentOption)
            this.addStudentForm.set(addStudentForm)
        }

        const allStudentsInGroup = allGroups.flatMap(g => g.members)
        // TODO remove those who are already applied to related labworks
        this.fellowStudents$ = this.userService.getAllWithFilter({attribute: 'status', value: 'student'}).pipe(
            map(students => students.filter(s => !exists(allStudentsInGroup, x => x.id === s.id)))
        )

        setupStudentFormGroup()
    }

    ngOnDestroy() {
        this.studentOption()?.onDestroy()
    }

    private rebindStudentOptions = () => {
        const studentOption = this.studentOption()

        // filteredOptions is signal-backed, so the template picks up the rebound stream
        studentOption?.bindOptions(this.fellowStudents$)
    }

    prepareTableContent = (user: User, index: number, attr: string): string => {
        switch (attr) {
            case 'index':
                return (index + 1).toString()
            case 'name':
                return `${user.lastname}, ${user.firstname}`
            default:
                return propertyOf(user, attr)
        }
    }

    userFormControl = (): AbstractControl =>
        this.addStudentFormGroup.controls[this.addStudentForm()!.formControlName]

    userFromControl = (): User =>
        this.userFormControl().value as User

    shouldAllowSwapping = (): boolean =>
        this.otherGroups().length > 0

    move = (member: User, dest: GroupAtom) => {
        const movementMsg = (result: GroupMovementResult): string => {
            const cardsUpdated = result.updatedReportCardEntries.length !== 0
            let msg = result.changedMembership ? `moved into group ${result.newMembership.group}` : 'failed to move into dest group'
            if (cardsUpdated) {
                msg += ` and updated ${result.updatedReportCardEntries.length} reportcard entries`
            }
            return msg
        }

        const result$ = this.lwmService.moveStudentToGroup(
            this.courseId,
            {
                labwork: this.labworkId,
                student: member.id,
                srcGroup: this.groupId,
                destGroup: dest.id
            }
        )

        // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
        subscribe(result$, result => {
            removeFromDataSource(this.dataSource)(m => m.id === member.id)

            this.otherGroups.update(gs => gs.map(g =>
                g.id === dest.id ? {...g, members: [...g.members, member]} : g
            ))
            this.updateTitle()
            this.alertService.reportSuccess(movementMsg(result))
        })
    }

    delete = (member: User) => {
        const deletionMsg = (result: GroupDeletionResult): string => {
            const cardsCreated = result.reportCardEntries.length !== 0
            let msg = result.changedMembership ? 'removed group membership' : 'not removed group membership'
            msg += ` and application: ${JSON.stringify(result.labworkApplication)}`
            if (cardsCreated) {
                msg += ` and ${result.reportCardEntries.length} reportcard entries`
            }
            return msg
        }

        const updateStudentsByAdding = () => {
            this.fellowStudents$ = this.fellowStudents$.pipe(
                tap(xs => xs.push(member))
            )

            this.rebindStudentOptions()
        }

        const delete$ = () => this.lwmService.removeStudentFromGroup(
            this.courseId,
            {
                labwork: this.labworkId,
                group: this.groupId,
                student: member.id
            }
        )

        const result$ = openDialog(
            ConfirmDialogComponent.instance(this.dialog, {title: `${formatUser(member)} aus der Gruppe dauerhaft entfernen?`}),
            res => res === ConfirmationResult.ok ? delete$() : EMPTY
        )

        // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
        subscribe(result$, result => {
            removeFromDataSource(this.dataSource)(m => m.id === member.id)

            updateStudentsByAdding()
            this.updateTitle()
            this.alertService.reportSuccess(deletionMsg(result))
        })
    }

    add = (member: User) => {
        const creationMsg = (result: GroupInsertionResult): string => {
            const cardsCreated = result.reportCardEntries.length !== 0
            let msg = `created group membership ${JSON.stringify(result.membership)}`
            if (cardsCreated) {
                msg += ` and ${result.reportCardEntries.length} reportcard entries`
            }
            return msg
        }

        const updateStudentsByRemoving = () => {
            this.fellowStudents$ = this.fellowStudents$.pipe(
                map(xs => xs.filter(x => x.id !== member.id))
            )

            this.rebindStudentOptions()
        }

        const result$ = this.lwmService.insertStudentIntoGroup(
            this.courseId,
            {
                labwork: this.labworkId,
                group: this.groupId,
                student: member.id
            }
        )

        // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
        subscribe(result$, result => {
            addToDataSource(this.dataSource)(member)
            resetControl(this.userFormControl())

            updateStudentsByRemoving()
            this.updateTitle()
            this.alertService.reportSuccess(creationMsg(result))
        })
    }

    fastForward = (member: User) =>
        this.evalExplicit(member, 'fastForward')

    fire = (member: User) =>
        this.evalExplicit(member, 'fire')

    private evalExplicit = (member: User, kind: ExplicitEvaluationKind) => {
        const go = () => this.lwmService.evaluateExplicit(
            this.courseId,
            {
                student: member.id,
                labwork: this.labworkId,
                group: this.groupId,
                kind: kind
            }
        )

        const title = () => {
            switch (kind) {
                case 'fastForward':
                    return `${formatUser(member)} das Praktikum vorzeitig anerkennen?`
                case 'fire':
                    return `${formatUser(member)} endgültig aus dem Praktikum werfen?`
            }
        }

        const successMsg = () => {
            switch (kind) {
                case 'fastForward':
                    return `Praktikum von ${formatUser(member)} vorzeitig anerkannt.`
                case 'fire':
                    return `${formatUser(member)} aus dem Praktikum geworfen`
            }
        }

        const result$ = openDialog(
            ConfirmDialogComponent.instance(this.dialog, {title: title()}),
            res => res === ConfirmationResult.ok ? go() : EMPTY
        )

        // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
        subscribe(result$, _ => {
            removeFromDataSource(this.dataSource)(m => m.id === member.id)
            this.updateTitle()
            this.alertService.reportSuccess(successMsg())
        })
    }
}
