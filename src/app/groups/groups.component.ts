import {Component, computed, inject} from '@angular/core'
import {rxResource, toSignal} from '@angular/core/rxjs-interop'
import {LabworkService} from '../services/labwork.service'
import {ActivatedRoute, Router} from '@angular/router'
import {GroupService} from '../services/group.service'
import {map} from 'rxjs'
import {GroupAtom} from '../models/group.model'
import {User} from '../models/user.model'
import {LabworkAtom} from '../models/labwork.model'
import {Card, CardListComponent} from '../card-list/card-list.component'
import {fullUserName} from '../utils/component.utils'
import {compareUsers} from '../utils/sort'
import {UserContext} from '../security/user-context'
import {initiateDownloadWithDefaultFilenameSuffix} from '../xls-download/xls-download'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {LWMActionType} from '../table-action-button/lwm-actions'

const toCards = (groups: GroupAtom[]): Card<GroupAtom, User>[] =>
    groups
        .sort((a, b) => a.label.localeCompare(b.label))
        .map(group => ({
            value: group,
            entries: [...group.members].sort(compareUsers)
        }))

@Component({
    selector: 'lwm-groups',
    templateUrl: './groups.component.html',
    imports: [AbstractHeaderComponent, CardListComponent]
})
export class GroupsComponent {
    private readonly groupService = inject(GroupService)
    private readonly labworkService = inject(LabworkService)
    private readonly user = inject(UserContext)
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)

    private readonly params = toSignal(this.route.paramMap, {requireSync: true})
    private readonly ids = computed(() => ({course: this.params().get('cid')!, labwork: this.params().get('lid')!}))

    readonly labwork = rxResource({
        params: this.ids,
        stream: ({params}) => this.labworkService.get(params.course, params.labwork)
    })
    readonly groups = rxResource({
        params: this.ids,
        stream: ({params}) => this.groupService.getAll(params.course, params.labwork).pipe(map(toCards))
    })

    readonly canEdit = computed(() => this.user.canManageCourse(this.ids().course))
    readonly actionTypes = computed((): LWMActionType[] => (this.canEdit() ? ['download'] : []))

    download(labwork: LabworkAtom) {
        // Must finish even if the view is closed.
        this.groupService.download(labwork.course.id, labwork.id).subscribe(blob => {
            initiateDownloadWithDefaultFilenameSuffix('Gruppen', labwork, blob)
        })
    }

    displayUser = fullUserName

    displayCampusId = (user: User): string => user.campusId

    onEdit = (group: GroupAtom) => this.router.navigate([group.id], {relativeTo: this.route})

    cardTitle = (group: GroupAtom): string => `${group.label} - ${group.members.length} Teilnehmer`
}
