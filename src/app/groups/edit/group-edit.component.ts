import {Component, inject, signal} from '@angular/core'
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop'
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms'
import {MatDialog} from '@angular/material/dialog'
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
import {GroupAtom} from '../../models/group.model'
import {combineLatest, distinctUntilChanged, EMPTY, map, switchMap} from 'rxjs'
import {User} from '../../models/user.model'
import {FormInputOption} from '../../shared-dialogs/forms/form.input.option'
import {actions} from '../../table-action-button/lwm-actions'
import {ActivatedRoute} from '@angular/router'
import {GroupService} from '../../services/group.service'
import {UserService} from '../../services/user.service'
import {invalidChoiceKey} from '../../utils/form.validator'
import {isUser} from '../../utils/type.check.utils'
import {formatUser} from '../../utils/component.utils'
import {
    ExplicitEvaluationKind,
    GroupDeletionResult,
    GroupInsertionResult,
    GroupMovementResult,
    LwmService
} from '../../services/lwm.service'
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
    imports: [
        AbstractHeaderComponent,
        MatTable,
        MatColumnDef,
        MatHeaderCellDef,
        MatHeaderCell,
        MatCellDef,
        MatCell,
        MatButton,
        MatTooltip,
        MatMenuTrigger,
        MatIcon,
        MatMenu,
        MatMenuContent,
        MatMenuItem,
        MatHeaderRowDef,
        MatHeaderRow,
        MatRowDef,
        MatRow,
        MatCard,
        MatCardContent,
        ReactiveFormsModule,
        MatFormField,
        MatLabel,
        MatInput,
        MatAutocompleteTrigger,
        MatAutocomplete,
        MatOption,
        MatError,
        MatCardActions,
        AsyncPipe
    ]
})
export class GroupEditComponent {
    readonly actions = actions
    private readonly route = inject(ActivatedRoute)
    private readonly groupService = inject(GroupService)
    private readonly userService = inject(UserService)
    private readonly lwmService = inject(LwmService)
    private readonly alertService = inject(AlertService)
    private readonly dialog = inject(MatDialog)

    readonly group = signal<GroupAtom | undefined>(undefined)
    readonly otherGroups = signal<GroupAtom[]>([])
    readonly displayedColumns = ['index', 'name', 'systemId', 'action']

    // Moving or grading a student does not make them eligible for a new membership.
    private readonly assigned = signal(new Set<string>())
    private readonly available$ = combineLatest([
        this.route.paramMap.pipe(
            map(params => params.get('cid')!),
            distinctUntilChanged(),
            switchMap(course => this.userService.getAllRestricted(course, {status: ['student']}))
        ),
        toObservable(this.assigned)
    ]).pipe(map(([students, assigned]) => students.filter(s => !assigned.has(s.id))))

    readonly studentOption = new FormInputOption<User>('member', invalidChoiceKey, true, formatUser, this.available$)
    readonly addStudentFormGroup = new FormGroup({
        member: new FormControl<User | string>('', this.studentOption.validator)
    })

    constructor() {
        this.studentOption.onInit(this.addStudentFormGroup)
        this.route.paramMap
            .pipe(
                switchMap(params => {
                    const course = params.get('cid')
                    const labwork = params.get('lid')
                    this.group.set(undefined)
                    resetControl(this.addStudentFormGroup.controls.member)
                    return course && labwork
                        ? this.groupService
                              .getAllWithFilter(course, labwork)
                              .pipe(map(groups => ({groups, id: params.get('gid')})))
                        : EMPTY
                }),
                takeUntilDestroyed()
            )
            .subscribe(({groups, id}) => {
                const group = groups.find(g => g.id === id)
                if (!group) return

                this.group.set({
                    ...group,
                    members: [...group.members].sort((a, b) => a.lastname.localeCompare(b.lastname))
                })
                this.otherGroups.set(groups.filter(g => g.id !== id).sort((a, b) => a.label.localeCompare(b.label)))
                this.assigned.set(new Set(groups.flatMap(g => g.members.map(m => m.id))))
            })
    }

    private removeMember(member: User) {
        this.group.update(group => group && {...group, members: group.members.filter(m => m.id !== member.id)})
    }

    // Let writes finish after navigation, but only update the group they belong to.
    move = (group: GroupAtom, member: User, dest: GroupAtom) => {
        const movementMsg = (result: GroupMovementResult): string => {
            const cardsUpdated = result.updatedReportCardEntries.length !== 0
            let msg = result.changedMembership
                ? `moved into group ${result.newMembership.group}`
                : 'failed to move into dest group'
            if (cardsUpdated) {
                msg += ` and updated ${result.updatedReportCardEntries.length} reportcard entries`
            }
            return msg
        }

        const result$ = this.lwmService.moveStudentToGroup(group.labwork.course, {
            labwork: group.labwork.id,
            student: member.id,
            srcGroup: group.id,
            destGroup: dest.id
        })

        result$.subscribe(result => {
            if (this.group()?.id !== group.id) return
            if (!result.changedMembership) return this.alertService.reportError(new Error(movementMsg(result)))
            this.removeMember(member)

            this.otherGroups.update(gs => gs.map(g => (g.id === dest.id ? {...g, members: [...g.members, member]} : g)))
            this.alertService.reportSuccess(movementMsg(result))
        })
    }

    delete = (group: GroupAtom, member: User) => {
        const deletionMsg = (result: GroupDeletionResult): string => {
            const cardsCreated = result.reportCardEntries.length !== 0
            let msg = result.changedMembership ? 'removed group membership' : 'not removed group membership'
            msg += ` and application: ${JSON.stringify(result.labworkApplication)}`
            if (cardsCreated) {
                msg += ` and ${result.reportCardEntries.length} reportcard entries`
            }
            return msg
        }

        const delete$ = () =>
            this.lwmService.removeStudentFromGroup(group.labwork.course, {
                labwork: group.labwork.id,
                group: group.id,
                student: member.id
            })

        const result$ = openDialog(
            ConfirmDialogComponent.instance(this.dialog, {
                title: `${formatUser(member)} aus der Gruppe dauerhaft entfernen?`
            }),
            res => (res === ConfirmationResult.ok ? delete$() : EMPTY)
        )

        result$.subscribe(result => {
            if (this.group()?.id !== group.id) return
            if (!result.changedMembership) return this.alertService.reportError(new Error(deletionMsg(result)))
            this.removeMember(member)

            this.assigned.update(ids => {
                const updated = new Set(ids)
                updated.delete(member.id)
                return updated
            })
            this.alertService.reportSuccess(deletionMsg(result))
        })
    }

    add = (group: GroupAtom) => {
        const member = this.addStudentFormGroup.controls.member.value
        if (!isUser(member) || this.assigned().has(member.id)) return

        const creationMsg = (result: GroupInsertionResult): string => {
            const cardsCreated = result.reportCardEntries.length !== 0
            let msg = `created group membership ${JSON.stringify(result.membership)}`
            if (cardsCreated) {
                msg += ` and ${result.reportCardEntries.length} reportcard entries`
            }
            return msg
        }

        const result$ = this.lwmService.insertStudentIntoGroup(group.labwork.course, {
            labwork: group.labwork.id,
            group: group.id,
            student: member.id
        })

        result$.subscribe(result => {
            if (this.group()?.id !== group.id) return
            this.group.update(g => g && {...g, members: [...g.members, member]})
            this.assigned.update(ids => new Set(ids).add(member.id))
            resetControl(this.addStudentFormGroup.controls.member)
            this.alertService.reportSuccess(creationMsg(result))
        })
    }

    evalExplicit = (group: GroupAtom, member: User, kind: ExplicitEvaluationKind) => {
        const go = () =>
            this.lwmService.evaluateExplicit(group.labwork.course, {
                student: member.id,
                labwork: group.labwork.id,
                group: group.id,
                kind
            })

        const name = formatUser(member)
        const title =
            kind === 'fastForward'
                ? `${name} das Praktikum vorzeitig anerkennen?`
                : `${name} endgültig aus dem Praktikum werfen?`
        const result$ = openDialog(ConfirmDialogComponent.instance(this.dialog, {title}), res =>
            res === ConfirmationResult.ok ? go() : EMPTY
        )

        result$.subscribe(() => {
            if (this.group()?.id !== group.id) return
            this.removeMember(member)
            this.alertService.reportSuccess(
                kind === 'fastForward'
                    ? `Praktikum von ${name} vorzeitig anerkannt.`
                    : `${name} aus dem Praktikum geworfen`
            )
        })
    }
}
