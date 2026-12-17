import {Component, DestroyRef, OnChanges, OnInit, inject, input} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {GradableEntry} from '../../models/report-card-entry.model'
import {FormControl, ReactiveFormsModule} from '@angular/forms'
import {createAssessmentWriter} from '../assessment-writer'
import {filter} from 'rxjs'
import {MatInput} from '@angular/material/input'
import {MatFormField} from '@angular/material/form-field'

@Component({
    selector: 'lwm-entry-type-bonus-field',
    templateUrl: './entry-type-bonus-field.component.html',
    styleUrls: ['./entry-type-bonus-field.component.scss'],
    imports: [MatFormField, MatInput, ReactiveFormsModule]
})
export class EntryTypeBonusFieldComponent implements OnInit, OnChanges {
    private readonly destroyRef = inject(DestroyRef)

    fc?: FormControl<number | null>

    readonly entry = input.required<GradableEntry>()
    readonly attr = input.required<string>()
    readonly canApprove = input.required<boolean>()
    private readonly save = createAssessmentWriter(this.entry)

    ngOnInit() {
        const bonus = this.bonus()
        if (!bonus) return

        this.fc = new FormControl({value: bonus.int, disabled: !this.canApprove()})
        this.fc.valueChanges
            .pipe(
                filter((value): value is number => this.canApprove() && Number.isFinite(value)),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(int => {
                this.save({...bonus, int}, () => {
                    if (this.fc?.value !== null && this.fc?.value !== this.bonus()?.int) this.resetValue()
                })
            })
    }

    ngOnChanges() {
        if (this.canApprove()) this.fc?.enable({emitEvent: false})
        else this.fc?.disable({emitEvent: false})
    }

    private bonus() {
        return this.entry().entryTypes.find(type => type.entryType === this.attr())
    }

    resetValue() {
        this.fc?.setValue(this.bonus()?.int ?? null, {emitEvent: false})
    }
}
