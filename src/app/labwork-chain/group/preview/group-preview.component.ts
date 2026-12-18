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
import {ActionType, AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-group-preview',
    templateUrl: './group-preview.component.html',
    styleUrls: ['./group-preview.component.scss'],
    imports: [AbstractHeaderComponent, AbstractGroupViewComponent]
})
export class GroupPreviewComponent {
    private readonly dialog = inject(MatDialog)
    private readonly scheduleService = inject(ScheduleEntryService)
    private readonly loadingService = inject(LoadingService)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly applications = input.required<Readonly<number>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly preview = input<Readonly<SchedulePreview>>()

    readonly schedulePreviewEmitter = output<SchedulePreview>()

    readonly actions = computed<ActionType[]>(() =>
        this.hasPermission() ? [{type: 'preview', label: 'Vorschau'}] : []
    )
    readonly scheduleEntries = computed(() => {
        const preview = this.preview()
        return preview ? previewEntries(preview.plan) : []
    })
    protected describe({date, start, end, group, members}: SchedulePreview['conflicts'][number]) {
        const label = this.preview()?.plan.groups.find(({id}) => id === group)?.label ?? group
        const when = `${format(new Date(`${date}T00:00`), 'dd.MM.yyyy')}, ${start.slice(0, 5)} bis ${end.slice(0, 5)} Uhr`
        return `Gruppe ${label}, ${when}: ${members.length} Personen haben zur selben Zeit einen anderen Termin.`
    }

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
