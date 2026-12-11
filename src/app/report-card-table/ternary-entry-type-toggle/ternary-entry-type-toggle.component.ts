import {Component, DestroyRef, OnInit, inject, input, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {ReportCardEntryAtom, ReportCardEntryType} from '../../models/report-card-entry.model'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {identity} from 'rxjs'
import {mapUndefined, subscribe} from '../../utils/functions'
import {MatButtonToggleGroup, MatButtonToggle} from '@angular/material/button-toggle'

enum TernaryState {
    passed = 3201,
    failed = 3200,
    neutral = 42
}

@Component({
    selector: 'lwm-ternary-entry-type-toggle',
    templateUrl: './ternary-entry-type-toggle.component.html',
    styleUrls: ['./ternary-entry-type-toggle.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatButtonToggleGroup, MatButtonToggle]
})
export class TernaryEntryTypeToggleComponent implements OnInit {
    private readonly service = inject(ReportCardEntryTypeService)
    private readonly destroyRef = inject(DestroyRef)

    readonly entry = input.required<ReportCardEntryAtom>()
    readonly attr = input.required<string>()
    readonly canApprove = input.required<boolean>()

    state?: TernaryState

    passed = TernaryState.passed
    failed = TernaryState.failed
    neutral = TernaryState.neutral

    onChange = (value: number) => {
        const update$ = (t: ReportCardEntryType) =>
            this.service.update(this.entry().labwork.course, t.id, {...t, bool: this.fromNumber(value)})

        mapUndefined(
            this.currentType(),
            t => subscribe(update$(t).pipe(takeUntilDestroyed(this.destroyRef)), identity)
        )
    }

    ngOnInit(): void {
        this.state = mapUndefined(
            this.currentType(),
            this.fromReportCardEntryType
        )
    }

    private currentType = (): ReportCardEntryType | undefined =>
        this.entry().entryTypes.find(_ => _.entryType === this.attr())

    private fromReportCardEntryType = (t: ReportCardEntryType): TernaryState => {
        const bool = t.bool

        if (bool === null) {
            return TernaryState.neutral
        }

       return bool ? TernaryState.passed : TernaryState.failed
    }

    private fromNumber = (n: number): boolean | undefined => {
        switch (n) {
            case this.passed:
                return true
            case this.failed:
                return false
            case this.neutral:
            default:
                return undefined
        }
    }
}
