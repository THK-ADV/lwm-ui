import {AbstractControl, FormGroup, ValidatorFn} from '@angular/forms'
import {combineLatest, debounce, map, Observable, of, startWith, tap, timer} from 'rxjs'
import {FormInputData} from './form.input'
import {mandatoryOptionsValidator, optionalOptionsValidator} from '../../utils/form.validator'

export class FormInputOption<Option> implements FormInputData<string> {
    readonly type = 'options'
    readonly value = ''
    readonly validator: ValidatorFn
    control!: AbstractControl
    filteredOptions!: Observable<Option[]>

    constructor(
        readonly controlName: string,
        private readonly errorKey: string,
        required: boolean,
        private readonly display: (value: Option) => string,
        private readonly options$: Observable<Option[]>,
        private readonly debounceMs = 200,
        private readonly selected?: (options: Option[]) => Option | undefined
    ) {
        this.validator = required ? mandatoryOptionsValidator() : optionalOptionsValidator()
    }

    onInit(group: FormGroup) {
        this.control = group.controls[this.controlName]
        const options$ = this.options$.pipe(tap(options => {
            const selected = this.selected?.(options)
            if (selected !== undefined) this.control.setValue(selected)
        }))
        const search$ = this.control.valueChanges.pipe(
            startWith(this.control.value),
            debounce(value => value && this.debounceMs ? timer(this.debounceMs) : of(null)),
            map(value => (typeof value === 'string' ? value : this.displayFn(value)).toLowerCase())
        )

        this.filteredOptions = combineLatest([options$, search$]).pipe(
            map(([options, query]) => query
                ? options.filter(option => this.display(option).toLowerCase().includes(query))
                : options)
        )
    }

    displayFn = (object?: Option | null): string => object ? this.display(object) : ''

    hasError = (): boolean => this.control.touched && this.control.hasError(this.errorKey)

    getErrorMessage = (): string => this.control.getError(this.errorKey)
}
