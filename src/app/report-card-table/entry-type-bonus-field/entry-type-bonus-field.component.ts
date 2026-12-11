import {Component, DestroyRef, OnInit, inject, input, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {ReportCardEntryAtom, ReportCardEntryType} from '../../models/report-card-entry.model'
import {FormControl, ReactiveFormsModule} from '@angular/forms'
import {ReportCardEntryTypeService} from '../../services/report-card-entry-type.service'
import {isNumber} from '../../models/time.model'
import {mapUndefined, subscribe} from '../../utils/functions'
import {isString} from '../../utils/type.check.utils'
import {distinctUntilChanged} from 'rxjs/operators'
import {MatInput} from '@angular/material/input'
import {MatFormField} from '@angular/material/form-field'

@Component({
    selector: 'lwm-entry-type-bonus-field',
    templateUrl: './entry-type-bonus-field.component.html',
    styleUrls: ['./entry-type-bonus-field.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatFormField, MatInput, ReactiveFormsModule]
})
export class EntryTypeBonusFieldComponent implements OnInit {
    private readonly service = inject(ReportCardEntryTypeService)
    private readonly destroyRef = inject(DestroyRef)

    fc?: FormControl

    readonly entry = input.required<ReportCardEntryAtom>()
    readonly attr = input.required<string>()
    readonly canApprove = input.required<boolean>()

    ngOnInit(): void {
        this.createFormControl()
    }

    private createFormControl = () => {
        const updateChanges = (entry: Readonly<ReportCardEntryType>, v: number) => {
            const update$ = this.service.update(this.entry().labwork.course, entry.id, {...entry, int: v})
            const updateUI = (u: ReportCardEntryType) => this.entry().entryTypes = this.entry().entryTypes.map(x => x.id === u.id ? u : x)
            subscribe(update$.pipe(takeUntilDestroyed(this.destroyRef)), updateUI)
        }

        const isValidNumber = (v: any): v is number =>
            v !== null && v !== undefined && isNumber(v)

        mapUndefined(
            this.maybeBonus(),
            entry => {
                this.fc = new FormControl(entry.int)

                if (!this.canApprove()) {
                    this.fc.disable()
                }
                subscribe(this.fc.valueChanges.pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)), v => {
                    if (isValidNumber(v)) {
                        updateChanges(entry, v)
                    }
                })
            })
    }

    private maybeBonus = (): ReportCardEntryType | undefined =>
        this.entry().entryTypes.find(_ => _.entryType === this.attr())

    focusOut = (value: any, fc: FormControl) => {
        if (isString(value)) {
            fc.setValue(this.maybeBonus()?.int, {emitEvent: false})
        }
    }


}
