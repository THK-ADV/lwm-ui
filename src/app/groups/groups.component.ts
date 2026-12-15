import {Component, DestroyRef, OnInit, computed, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkService} from '../services/labwork.service'
import {ActivatedRoute, Router} from '@angular/router'
import {fetchLabwork$} from '../utils/component.utils'
import {GroupService} from '../services/group.service'
import {catchError, EMPTY, map, switchMap, tap} from 'rxjs'
import {GroupAtom} from '../models/group.model'
import {User} from '../models/user.model'
import {LabworkAtom} from '../models/labwork.model'
import {Card, CardListComponent} from '../card-list/card-list.component'
import {UserContext} from '../security/user-context'
import {initiateDownloadWithDefaultFilenameSuffix} from '../xls-download/xls-download'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-groups',
    templateUrl: './groups.component.html',
    styleUrls: ['./groups.component.scss'],
    imports: [AbstractHeaderComponent, CardListComponent]
})
export class GroupsComponent implements OnInit {
    private readonly groupService = inject(GroupService)
    private readonly labworkService = inject(LabworkService)
    private readonly user = inject(UserContext)
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = signal<Readonly<LabworkAtom> | undefined>(undefined)

    readonly canEdit = computed(() => {
        const labwork = this.labwork()
        return !!labwork && this.user.canManageCourse(labwork.course.id)
    })

    readonly actionTypes = computed((): ActionType[] =>
        this.canEdit() ? [{type: 'download'}] : []
    )

    readonly groups = signal<Card<GroupAtom, User>[]>([])

    ngOnInit() {
        fetchLabwork$(this.route, this.labworkService).pipe(
            tap(labwork => {
                this.labwork.set(labwork)
                this.groups.set([])
            }),
            switchMap(labwork => this.groupService.getAllWithFilter(labwork.course.id, labwork.id).pipe(
                catchError(() => EMPTY)
            )),
            map(groups => groups.sort((a, b) => a.label.localeCompare(b.label)).map(group => ({
                value: group,
                entries: [...group.members].sort((a, b) => a.lastname.localeCompare(b.lastname))
            }))),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe(groups => this.groups.set(groups))
    }

    download() {
        const labwork = this.labwork()
        if (!labwork) {
            return
        }

        // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
        this.groupService.download(labwork.course.id, labwork.id).subscribe(blob => {
            initiateDownloadWithDefaultFilenameSuffix('Gruppen', labwork, blob)
        })
    }

    displayUser = (user: User): string => `${user.lastname}, ${user.firstname}`

    displaySystemId = (user: User): string => user.systemId

    onEdit = (group: GroupAtom) =>
        this.router.navigate([group.id], {relativeTo: this.route})

    cardTitle = (group: GroupAtom): string => `${group.label} - ${group.members.length} Teilnehmer`
}
