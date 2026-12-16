import {Component, DestroyRef, OnInit, inject, input} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {GradableEntry} from '../../models/report-card-entry.model'
import {FormControl, ReactiveFormsModule} from '@angular/forms'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {catchError, concatMap, EMPTY, filter} from 'rxjs'
import {MatInput} from '@angular/material/input'
import {MatFormField} from '@angular/material/form-field'

@Component({
    selector: 'lwm-entry-type-bonus-field',
    templateUrl: './entry-type-bonus-field.component.html',
    styleUrls: ['./entry-type-bonus-field.component.scss'],
    imports: [MatFormField, MatInput, ReactiveFormsModule]
})
export class EntryTypeBonusFieldComponent implements OnInit {
    private readonly service = inject(ReportCardEntryTypeService)
    private readonly destroyRef = inject(DestroyRef)

    fc?: FormControl<number | null>

    readonly entry = input.required<GradableEntry>()
    readonly attr = input.required<string>()
    readonly canApprove = input.required<boolean>()

    ngOnInit() {
        const entry = this.bonus()
        if (!entry) return

        this.fc = new FormControl({value: entry.int, disabled: !this.canApprove()})
        this.fc.valueChanges
            .pipe(
                filter((value): value is number => Number.isFinite(value)),
                concatMap(int =>
                    this.service.update(this.entry().labwork.course, entry.id, {...entry, int}).pipe(
                        catchError(() => {
                            if (this.fc?.value === int) this.resetValue()
                            return EMPTY
                        })
                    )
                ),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(updated => {
                this.entry().entryTypes = this.entry().entryTypes.map(type => (type.id === updated.id ? updated : type))
            })
    }

    private bonus() {
        return this.entry().entryTypes.find(type => type.entryType === this.attr())
    }

    resetValue() {
        this.fc?.setValue(this.bonus()?.int ?? null, {emitEvent: false})
    }
}
