import {Component, DestroyRef, computed, inject, input} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {catchError, EMPTY} from 'rxjs'
import {GradableEntry, ReportCardEntryType} from '../../models/report-card-entry.model'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {MatButtonToggle, MatButtonToggleChange, MatButtonToggleGroup} from '@angular/material/button-toggle'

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

    readonly currentType = computed(() => this.storedType())

    onChange(type: ReportCardEntryType, {source, value}: MatButtonToggleChange) {
        this.service
            .update(this.entry().labwork.course, type.id, {...type, bool: value ?? undefined})
            .pipe(
                catchError(() => {
                    const group = source.buttonToggleGroup
                    if (group.value === value) group.value = this.storedType()?.bool ?? null
                    return EMPTY
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(updated => {
                this.entry().entryTypes = this.entry().entryTypes.map(type => (type.id === updated.id ? updated : type))
            })
    }

    private storedType() {
        return this.entry().entryTypes.find(type => type.entryType === this.attr())
    }
}
