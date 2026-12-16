import {Component, DestroyRef, computed, inject, input} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {GradableEntry, ReportCardEntryType} from '../../models/report-card-entry.model'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {MatButtonToggleGroup, MatButtonToggle} from '@angular/material/button-toggle'

@Component({
    selector: 'lwm-ternary-entry-type-toggle',
    templateUrl: './ternary-entry-type-toggle.component.html',
    styleUrls: ['./ternary-entry-type-toggle.component.scss'],
    imports: [MatButtonToggleGroup, MatButtonToggle]
})
export class TernaryEntryTypeToggleComponent {
    private readonly service = inject(ReportCardEntryTypeService)
    private readonly destroyRef = inject(DestroyRef)

    readonly entry = input.required<GradableEntry>()
    readonly attr = input.required<string>()
    readonly canApprove = input.required<boolean>()

    readonly currentType = computed(() => this.entry().entryTypes.find(t => t.entryType === this.attr()))

    onChange(type: ReportCardEntryType, value: boolean | null) {
        this.service
            .update(this.entry().labwork.course, type.id, {...type, bool: value ?? undefined})
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe()
    }
}
