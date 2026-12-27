import {Component, DestroyRef, computed, inject, input, output} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../../../models/labwork.model'
import {ScheduleEntryService, SchedulePreview} from '../../../services/schedule-entry.service'
import {MatDialog} from '@angular/material/dialog'
import {openDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {GroupPreviewModalComponent} from './group-preview-modal/group-preview-modal.component'
import {AbstractGroupViewComponent} from '../../abstract-group-view/abstract-group-view.component'
import {previewEntries} from '../../schedule/preview/schedule-preview-view-model'
import {format} from '../../../utils/lwmdate-adapter'
import {LoadingService} from '../../../services/loading.service'
import {AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'
import {LWMActionType} from '../../../table-action-button/lwm-actions'

@Component({
    selector: 'lwm-group-preview',
    templateUrl: './group-preview.component.html',
    imports: [AbstractHeaderComponent, AbstractGroupViewComponent]
})
export class GroupPreviewComponent {
    private readonly dialog = inject(MatDialog)
    private readonly scheduleService = inject(ScheduleEntryService)
    private readonly loadingService = inject(LoadingService)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly applications = input.required<number>()
    readonly hasPermission = input.required<boolean>()

    readonly preview = input<Readonly<SchedulePreview>>()

    readonly schedulePreviewEmitter = output<SchedulePreview>()

    readonly headerTitle = computed(() => `Gruppen-Vorschau für ${this.labwork().label}`)
    readonly actions = computed<LWMActionType[]>(() => (this.hasPermission() ? ['preview'] : []))
    readonly scheduleEntries = computed(() => {
        const preview = this.preview()
        return preview ? previewEntries(preview.plan) : []
    })
    readonly dateRange = computed(() => {
        const entries = this.scheduleEntries()
        if (!entries.length) return undefined

        let first = entries[0].date
        let last = first
        for (const {date} of entries) {
            if (date < first) first = date
            if (date > last) last = date
        }
        return {first: format(first, 'dd.MM.yyyy'), last: format(last, 'dd.MM.yyyy')}
    })

    protected describe({date, start, end, group, members}: SchedulePreview['conflicts'][number]) {
        const label = this.preview()?.plan.groups.find(({id}) => id === group)?.label
        const day = format(new Date(`${date}T00:00`), 'dd.MM.yyyy')
        const people = members.length === 1 ? '1 Person hat' : `${members.length} Personen haben`
        return `Grp. ${label}, ${day}, ${start.slice(0, 5)} - ${end.slice(0, 5)} Uhr: ${people} zur selben Zeit einen anderen Termin.`
    }

    onPreview() {
        const {course, id} = this.labwork()
        const dialog = GroupPreviewModalComponent.instance(this.dialog, this.applications())
        openDialog(dialog, ({strategy, considerSemesterIndex}) =>
            this.scheduleService
                .preview(course.id, id, strategy, considerSemesterIndex)
                .pipe(this.loadingService.withSpinning())
        )
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(preview => this.schedulePreviewEmitter.emit(preview))
    }
}
