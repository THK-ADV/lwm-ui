import {Component, DestroyRef, OnInit, computed, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkService} from '../services/labwork.service'
import {ActivatedRoute, Router} from '@angular/router'
import {fetchLabwork$} from '../utils/component.utils'
import {GroupService} from '../services/group.service'
import {map} from 'rxjs/operators'
import {GroupAtom} from '../models/group.model'
import {User} from '../models/user.model'
import {subscribe} from '../utils/functions'
import {LabworkAtom} from '../models/labwork.model'
import {MatDialog} from '@angular/material/dialog'
import {Card, CardListComponent} from '../card-list/card-list.component'
import {hasCourseManagerPermission} from '../security/user-authority-resolver'
import {LWMActionType} from '../table-action-button/lwm-actions'
import {initiateDownloadWithDefaultFilenameSuffix} from '../xls-download/xls-download'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-groups',
    templateUrl: './groups.component.html',
    styleUrls: ['./groups.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, CardListComponent]
})
export class GroupsComponent implements OnInit {
    private readonly dialog = inject(MatDialog)
    private readonly groupService = inject(GroupService)
    private readonly labworkService = inject(LabworkService)
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)
    private readonly destroyRef = inject(DestroyRef)

    readonly headerTitle = signal('Gruppen')
    readonly labwork = signal<Readonly<LabworkAtom> | undefined>(undefined)

    private readonly hasPermission = signal(false)

    readonly actionTypes = computed((): ActionType[] =>
        this.hasPermission() ? [{type: 'download', label: undefined}] : []
    )

    readonly groups = signal<Card<GroupAtom, User>[]>([])

    ngOnInit() {
        subscribe(fetchLabwork$(this.route, this.labworkService).pipe(takeUntilDestroyed(this.destroyRef)), labwork => {
            this.headerTitle.update(t => t + ` für ${labwork.label}`)
            this.labwork.set(labwork)

            this.setupPermissionChecks(labwork.course.id)
            this.fetchGroups(labwork)
        })
    }

    private setupPermissionChecks = (courseId: string) => {
        this.hasPermission.set(hasCourseManagerPermission(this.route, courseId))
    }

    private fetchGroups(l: LabworkAtom) {
        const groups$ = this.groupService.getAllWithFilter(l.course.id, l.id).pipe(
            map(gs => gs.sort((lhs, rhs) => lhs.label.localeCompare(rhs.label))),
            map(gs => gs.map(g => {
                g.members = g.members.sort((lhs, rhs) => lhs.lastname.localeCompare(rhs.lastname))
                return g
            }))
        )

        subscribe(groups$.pipe(takeUntilDestroyed(this.destroyRef)), groups => {
            this.groups.set(groups.map(g => ({value: g, entries: g.members})))
        })
    }

    onAction = (action: LWMActionType) => {
        switch (action) {
            case 'download':
                this.download()
                break
            default:
                break
        }
    }

    private download = () => {
        const labwork = this.labwork()
        if (!labwork) {
            return
        }

        // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
        subscribe(this.groupService.download(labwork.course.id, labwork.id), blob => {
            initiateDownloadWithDefaultFilenameSuffix('Gruppen', labwork, blob)
        })
    }

    displayUser = (user: User): string => `${user.lastname}, ${user.firstname}`

    displaySystemId = (user: User): string => user.systemId

    onEdit = (group: GroupAtom) =>
        this.router.navigate([group.id], {relativeTo: this.route})

    canEdit = (): boolean => {
        return this.hasPermission()
    }

    cardTitle = (group: GroupAtom): string => `${group.label} - ${group.members.length} Teilnehmer`
}
