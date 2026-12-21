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
import {JsonPipe} from '@angular/common'

@Component({
    selector: 'lwm-group-preview',
    templateUrl: './group-preview.component.html',
    styleUrls: ['./group-preview.component.scss'],
    imports: [AbstractHeaderComponent, AbstractGroupViewComponent, JsonPipe]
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

    readonly headerTitle = computed(() => `Gruppen-Vorschau für ${this.labwork().label}`)
    readonly actions = computed<ActionType[]>(() =>
        this.hasPermission() ? [{type: 'preview', label: 'Vorschau'}] : []
    )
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
