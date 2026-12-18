import {Component, DestroyRef, OnInit, computed, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkService} from '../services/labwork.service'
import {ActivatedRoute, Router} from '@angular/router'
import {GroupService} from '../services/group.service'
import {catchError, EMPTY, map, merge, switchMap, tap} from 'rxjs'
import {GroupAtom} from '../models/group.model'
import {User} from '../models/user.model'
import {LabworkAtom} from '../models/labwork.model'
import {Card, CardListComponent} from '../card-list/card-list.component'
import {UserContext} from '../security/user-context'
import {initiateDownloadWithDefaultFilenameSuffix} from '../xls-download/xls-download'
import {ActionType, AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {LabworkHeaderComponent} from '../labwork-header/labwork-header.component'

const toCards = (groups: GroupAtom[]): Card<GroupAtom, User>[] =>
    groups
        .sort((a, b) => a.label.localeCompare(b.label))
        .map(group => ({
            value: group,
            entries: [...group.members].sort((a, b) => a.lastname.localeCompare(b.lastname))
        }))

@Component({
    selector: 'lwm-groups',
    templateUrl: './groups.component.html',
    styleUrls: ['./groups.component.scss'],
    imports: [LabworkHeaderComponent, AbstractHeaderComponent, CardListComponent]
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

    readonly actionTypes = computed((): ActionType[] => (this.canEdit() ? [{type: 'download'}] : []))

    readonly loaded = signal(false)
    readonly groups = signal<Card<GroupAtom, User>[]>([])

    ngOnInit() {
        this.route.paramMap
            .pipe(
                switchMap(params => {
                    const course = params.get('cid')!
                    const id = params.get('lid')!
                    this.labwork.set(undefined)
                    this.groups.set([])
                    this.loaded.set(false)

                    // Both render independently. HTTP failures are reported by HttpService.
                    return merge(
                        this.labworkService.get(course, id).pipe(
                            tap(labwork => this.labwork.set(labwork)),
                            catchError(() => EMPTY)
                        ),
                        this.groupService.getAll(course, id).pipe(
                            map(toCards),
                            tap(cards => {
                                this.groups.set(cards)
                                this.loaded.set(true)
                            }),
                            catchError(() => EMPTY)
                        )
                    )
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe()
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

    onEdit = (group: GroupAtom) => this.router.navigate([group.id], {relativeTo: this.route})

    cardTitle = (group: GroupAtom): string => `Gruppe ${group.label}, ${group.members.length} Mitglieder`
}
