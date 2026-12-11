import {Component, DestroyRef, OnInit, computed, inject, input, linkedSignal, output, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {LabworkAtom} from '../../../models/labwork.model'
import {Conflict, ScheduleEntryService, SchedulePreview} from '../../../services/schedule-entry.service'
import {compose, foldUndefined, isEmpty, mapUndefined, maxBy, minBy, nonEmpty, subscribe} from '../../../utils/functions'
import {MatDialog} from '@angular/material/dialog'
import {openDialog} from '../../../shared-dialogs/dialog-open-combinator'
import {GroupPreviewModalComponent} from './group-preview-modal/group-preview-modal.component'
import {Observable} from 'rxjs'
import {fetchPreview, SchedulePreviewConfig} from './group-preview-view-model'
import {ScheduleEntryLike, AbstractGroupViewComponent} from '../../abstract-group-view/abstract-group-view.component'
import {format} from '../../../utils/lwmdate-adapter'
import {LoadingService, withSpinning} from '../../../services/loading.service'
import {ActionType, AbstractHeaderComponent} from '../../../abstract-header/abstract-header.component'
import {JsonPipe} from '@angular/common'

interface SchedulePreviewResult {
    fitness: number
    conflicts: Conflict[]
}

@Component({
    selector: 'lwm-group-preview',
    templateUrl: './group-preview.component.html',
    styleUrls: ['./group-preview.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent, AbstractGroupViewComponent, JsonPipe]
})
export class GroupPreviewComponent implements OnInit {
    private readonly dialog = inject(MatDialog)
    private readonly scheduleService = inject(ScheduleEntryService)
    private readonly loadingService = inject(LoadingService)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly applications = input.required<Readonly<number>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly preview = input<Readonly<SchedulePreview>>()

    // the preview is reset while a new one is fetched
    private readonly currentPreview = linkedSignal(() => this.preview())

    readonly scheduleEntries = computed<Readonly<ScheduleEntryLike[]>>(() =>
        this.currentPreview()?.schedule.entries ?? []
    )

    readonly previewResult = computed<SchedulePreviewResult | undefined>(() =>
        mapUndefined(this.currentPreview(), p => ({conflicts: p.conflicts, fitness: p.fitness}))
    )

    readonly schedulePreviewEmitter = output<SchedulePreview>()

    readonly headerTitle = computed(() => `Gruppen-Vorschau für ${this.labwork().label}`)

    ngOnInit() {
        console.log('group preview component loaded')
    }

    canPreview = (): ActionType[] =>
        this.hasPermission() ? [{type: 'preview', label: 'Vorschau'}] : []

    onPreview = () => {
        const preview$ = openDialog(
            GroupPreviewModalComponent.instance(this.dialog, this.applications()),
            compose(this.fetchPreview, withSpinning(this.loadingService))
        )

        subscribe(preview$.pipe(takeUntilDestroyed(this.destroyRef)), p => this.schedulePreviewEmitter.emit(p))
    }

    hasConflicts = () =>
        foldUndefined(this.previewResult(), r => !isEmpty(r.conflicts), () => false)

    hasScheduleEntries = () =>
        nonEmpty(this.scheduleEntries())

    firstDate = () => {
        const min = minBy(this.scheduleEntries(), (lhs, rhs) => lhs.date.getTime() < rhs.date.getTime())
        return this.getFormattedDate(min)
    }

    lastDate = () => {
        const max = maxBy(this.scheduleEntries(), (lhs, rhs) => lhs.date.getTime() > rhs.date.getTime())
        return this.getFormattedDate(max)
    }

    private getFormattedDate = (entry: ScheduleEntryLike | undefined) => foldUndefined(entry, e => format(e.date, 'dd.MM.yyyy'), () => 'Kein Eintrag')

    private fetchPreview = (config: SchedulePreviewConfig): Observable<SchedulePreview> => {
        this.currentPreview.set(undefined)
        return fetchPreview(this.scheduleService, this.labwork())(config)
    }
}
