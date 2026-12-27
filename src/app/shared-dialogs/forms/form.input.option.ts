import {FormControl} from '@angular/forms'
import {combineLatest, debounce, map, Observable, of, startWith, tap, timer} from 'rxjs'
import {invalidChoiceKey, mandatoryOption, optionalOption} from '../../utils/form.validator'

export class FormInputOption<Option> {
    readonly filteredOptions: Observable<Option[]>

    constructor(
        readonly control: FormControl,
        required: boolean,
        private readonly display: (value: Option) => string,
        options$: Observable<Option[]>,
        debounceMs = 200,
        select?: (options: Option[]) => Option | undefined
    ) {
        control.setValidators(required ? mandatoryOption : optionalOption)
        control.updateValueAndValidity()

        const loaded$ = options$.pipe(
            tap(options => {
                const selected = select?.(options)
                if (selected !== undefined) control.setValue(selected)
            })
        )
        const search$ = control.valueChanges.pipe(
            startWith(control.value),
            debounce(value => (value && debounceMs ? timer(debounceMs) : of(null))),
            map(value => (typeof value === 'string' ? value : this.displayFn(value)).toLowerCase())
        )

        this.filteredOptions = combineLatest([loaded$, search$]).pipe(
            map(([options, query]) =>
                query ? options.filter(option => display(option).toLowerCase().includes(query)) : options
            )
        )
    }

    displayFn = (object?: Option | null): string => (object ? this.display(object) : '')

    hasError = (): boolean => this.control.touched && this.control.hasError(invalidChoiceKey)

    getErrorMessage = (): string => this.control.getError(invalidChoiceKey)
}
