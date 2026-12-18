import {Component, computed, input} from '@angular/core'
import {createAssessmentWriter} from '../assessment-writer'
import {GradableEntry, ReportCardEntryType} from '../../models/report-card-entry.model'
import {MatButtonToggle, MatButtonToggleChange, MatButtonToggleGroup} from '@angular/material/button-toggle'
import {MatIcon} from '@angular/material/icon'

@Component({
    selector: 'lwm-ternary-entry-type-toggle',
    templateUrl: './ternary-entry-type-toggle.component.html',
    styleUrls: ['./ternary-entry-type-toggle.component.scss'],
    imports: [MatButtonToggleGroup, MatButtonToggle, MatIcon]
})
export class TernaryEntryTypeToggleComponent {
    readonly entry = input.required<GradableEntry>()
    readonly attr = input.required<string>()
    readonly canApprove = input.required<boolean>()
    private readonly save = createAssessmentWriter(this.entry)

    readonly currentType = computed(() => this.storedType())

    onChange(type: ReportCardEntryType, {source, value}: MatButtonToggleChange) {
        this.save({...type, bool: value ?? undefined}, () => {
            source.buttonToggleGroup.value = this.storedType()?.bool ?? null
        })
    }

    private storedType() {
        return this.entry().entryTypes.find(type => type.entryType === this.attr())
    }
}
