import {signal} from '@angular/core'
import {BehaviorSubject, combineLatest, EMPTY, Observable, Subscription} from 'rxjs'
import {AbstractControl, FormGroup, ValidatorFn} from '@angular/forms'
import {debounceTime, map, startWith} from 'rxjs/operators'
import {FormInputData} from './form.input'
import {mandatoryOptionsValidator, optionalOptionsValidator} from '../../utils/form.validator'
import {foldUndefined, isEmpty, subscribe, voidF} from '../../utils/functions'

export class FormInputOption<Option> implements FormInputData<string> {
    readonly type: 'options'
    readonly validator: ValidatorFn | ValidatorFn[]
    readonly value: string

    private optionsSub?: Subscription
    private readonly options = new BehaviorSubject<Option[]>([])

    // the stream is replaced whenever options are (re)bound, possibly from an async callback. keeping it
    // in a signal lets templates which read `filteredOptions` (e.g. via the async pipe) pick up the new stream
    private readonly _filteredOptions = signal<Observable<Option[]> | undefined>(undefined)

    get filteredOptions(): Observable<Option[]> | undefined {
        return this._filteredOptions()
    }

    control!: Readonly<AbstractControl>

    constructor(
        readonly controlName: string,
        private readonly errorKey: string,
        private readonly required: boolean,
        private readonly display: (value: Option) => string,
        private readonly options$: Observable<Option[]>,
        private readonly debounce: number = 200,
        private readonly selected?: (options: Option[]) => Option | undefined
    ) {
        this.value = ''
        this.type = 'options'
        this.validator = required ? mandatoryOptionsValidator() : optionalOptionsValidator()
    }

    onInit = (group: FormGroup) => {
        this.control = group.controls[this.controlName]
        this.bindOptions0(this.options$, os => {
            foldUndefined(this.selected, f => foldUndefined(f(os), v => this.control.setValue(v), voidF), voidF)
        })
    }

    bindControl = (control: AbstractControl) => this.control = control

    bindOptionsIfNeeded = () => {
        if (isEmpty(this.options.value)) {
            this.bindOptions(this.options$)
        }
    }

    bindOptions = (options$: Observable<Option[]>) => {
        this.bindOptions0(options$, voidF)
    }

    reset = () => {
        this.bindOptions(EMPTY)
        this.onDestroy()
    }

    private bindOptions0 = (options$: Observable<Option[]>, completion: (os: Option[]) => void) => {
        this.optionsSub?.unsubscribe()
        this.options.next([])
        this.optionsSub = subscribe(options$, os => {
            this.options.next(os)
            completion(os)
        })

        const search$ = this.control.valueChanges.pipe(
            debounceTime(this.debounce),
            startWith(this.control.value),
            map(value => typeof value === 'string' ? value : this.displayFn(value))
        )
        this._filteredOptions.set(combineLatest([this.options, search$]).pipe(
            map(([options, search]) => search ? this.filter(options, search) : options)
        ))
    }

    onDestroy = () => {
        this.optionsSub?.unsubscribe()
    }

    private filter = (options: Option[], input: string): Option[] => {
        const filterValue = input.toLowerCase()
        return options.filter(t => this.display(t).toLowerCase().indexOf(filterValue) >= 0)
    }

    // used as MatAutocomplete#displayWith, which also passes empty values (rendered as an empty string)
    displayFn = (object?: Option | null): string =>
        object ? this.display(object) : ''

    hasError = (): boolean => {
        return !this.control.untouched && this.control.hasError(this.errorKey)
    }

    getErrorMessage = (): string => {
        return this.control.getError(this.errorKey)
    }
}
