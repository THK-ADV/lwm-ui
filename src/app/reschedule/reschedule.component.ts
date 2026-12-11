import {Component, DestroyRef, OnInit, ViewEncapsulation, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions} from '@angular/material/dialog'
import {MatCalendarCellCssClasses, MatDatepickerInput, MatDatepickerToggle, MatDatepicker} from '@angular/material/datepicker'
import {MatDatepickerInputEvent} from '@angular/material/datepicker'
import {ReportCardEntryAtom} from '../models/report-card-entry.model'
import {fullUserName} from '../utils/component.utils'
import {ReportCardEntryService, RescheduleCandidate} from '../services/report-card-entry.service'
import {isInThePast, subscribe} from '../utils/functions'
import {DIALOG_WIDTH} from '../shared-dialogs/dialog-constants'
import {AbstractControl, FormControl, FormGroup, Validators, ReactiveFormsModule, FormsModule} from '@angular/forms'
import {isDate} from '../utils/type.check.utils'
import {format, formatTime, LWMDateAdapter} from '../utils/lwmdate-adapter'
import {resetControl} from '../utils/form-control-utils'
import {ReportCardRescheduledAtom, ReportCardRescheduledProtocol, RescheduleReason} from '../models/report-card-rescheduled.model'
import {RescheduleService} from '../services/reschedule.service'
import {Time} from '../models/time.model'
import {Room} from '../models/room.model'
import {MatButton} from '@angular/material/button'
import {RescheduleCreateOwnComponent} from './reschedule-create-own/reschedule-create-own.component'
import {MatRadioGroup, MatRadioButton} from '@angular/material/radio'
import {MatOption} from '@angular/material/core'
import {MatSelect} from '@angular/material/select'
import {MatInput} from '@angular/material/input'
import {MatFormField, MatLabel, MatSuffix} from '@angular/material/form-field'

type DatePicked = 'candidate-date' | 'other-date' | 'none'
type ReschedulePickerMode = 'pick-available' | 'create-custom' | 'none'

const allReasons = (): RescheduleReason[] => [
    'Krankheit',
    'Terminkollision',
    'Erneuter Versuch',
    'Defizit',
    'Privat',
    'Sonstiges'
]

@Component({
    selector: 'lwm-reschedule',
    templateUrl: './reschedule.component.html',
    styleUrls: ['./reschedule.component.scss'],
    providers: LWMDateAdapter.defaultProviders(),
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        MatDialogTitle,
        ReactiveFormsModule,
        FormsModule,
        MatDialogContent,
        MatFormField,
        MatLabel,
        MatInput,
        MatDatepickerInput,
        MatDatepickerToggle,
        MatSuffix,
        MatDatepicker,
        MatSelect,
        MatOption,
        MatRadioGroup,
        MatRadioButton,
        RescheduleCreateOwnComponent,
        MatDialogActions,
        MatButton,
    ]
})
export class RescheduleComponent implements OnInit {
    private dialogRef = inject<MatDialogRef<RescheduleComponent, ReportCardRescheduledAtom>>(MatDialogRef)
    private reportCardEntryService = inject(ReportCardEntryService)
    private rescheduleService = inject(RescheduleService)
    private destroyRef = inject(DestroyRef)
    payload = inject<[ReportCardEntryAtom, ReportCardRescheduledAtom[]]>(MAT_DIALOG_DATA)

    readonly title: String
    readonly formGroup: FormGroup
    readonly dateControl: FormControl
    readonly reasonControl: FormControl
    readonly slotPickerControl: FormControl
    readonly modes: ReschedulePickerMode[]
    readonly reasons: string[]

    readonly datePickedMode = signal<DatePicked>('none')
    readonly reschedulePickerMode = signal<ReschedulePickerMode>('none')

    readonly slots = signal<RescheduleCandidate[]>([])

    // read by the datepicker's dateClass function
    private readonly rescheduleCandidates = signal<RescheduleCandidate[]>([])

    static instance(
        dialog: MatDialog,
        e: ReportCardEntryAtom,
        rs: ReportCardRescheduledAtom[]
    ): MatDialogRef<RescheduleComponent, ReportCardRescheduledAtom> {
        return dialog.open<RescheduleComponent>(RescheduleComponent, {
            minWidth: DIALOG_WIDTH,
            data: [e, rs]
        })
    }

    constructor() {
        this.title = `Termin ${this.payload[0].assignmentIndex + 1} (${this.payload[0].label}) von ${fullUserName(this.payload[0].student)} verschieben`
        this.modes = ['pick-available', 'create-custom']
        this.reasons = allReasons()

        this.dateControl = new FormControl(undefined, Validators.required)
        this.slotPickerControl = new FormControl(undefined, Validators.required)
        this.reasonControl = new FormControl(undefined, Validators.required)

        this.formGroup = new FormGroup({
            'date': this.dateControl,
            'slotPicker': this.slotPickerControl,
            'reason': this.reasonControl
        })
    }

    ngOnInit(): void {
        this.fetchRescheduleCandidates()
    }

    dateCSSClass = (d: Date): MatCalendarCellCssClasses =>
        this.rescheduleCandidates().find(_ => this.isSameDate(_.date, d)) ? 'example-custom-date-class' : ''

    onCancel = () =>
        this.dialogRef.close(undefined)

    onSubmit = () => {
        const isValid = (fc: AbstractControl): boolean =>
            fc.errors !== undefined

        const createOwn = () => {
            const start = this.formGroup.controls['start']
            const end = this.formGroup.controls['end']
            const room = this.formGroup.controls['room']

            if (![this.dateControl, this.reasonControl, start, end, room].every(isValid)) {
                return
            }

            const date = this.dateControl.value as Date
            const protocol = this.createProtocol(
                (room.value as Room).id,
                date,
                Time.fromTimeString(start.value, date),
                Time.fromTimeString(end.value, date),
                this.reasonControl.value
            )
            this.reschedule(protocol)
        }

        const createFromPick = () => {
            if (![this.dateControl, this.slotPickerControl, this.reasonControl].every(isValid)) {
                return
            }

            const candidate = this.slotPickerControl.value as RescheduleCandidate
            const reason = this.reasonControl.value as RescheduleReason
            const protocol = this.createProtocol(
                candidate.room.id,
                candidate.date,
                candidate.start,
                candidate.end,
                reason
            )

            this.reschedule(protocol)
        }

        switch (this.datePickedMode()) {
            case 'other-date':
                createOwn()
                break
            case 'candidate-date':
                switch (this.reschedulePickerMode()) {
                    case 'pick-available':
                        createFromPick()
                        break
                    case 'create-custom':
                        createOwn()
                        break
                    case 'none':
                        break
                }
                break
            case 'none':
                break
        }
    }

    onDateChange = ($event: MatDatepickerInputEvent<unknown>) => {
        const date = $event.value

        if (!isDate(date)) {
            return
        }

        const slots = this.rescheduleCandidates().filter(d => this.isSameDate(d.date, date))
        this.slots.set(slots)
        this.datePickedMode.set(slots.length > 0 ? 'candidate-date' : 'other-date')
        this.reschedulePickerMode.set('none')

        // slot picker is not required if user chooses custom slots
        this.resetSlotPickerControls()
    }

    slotLabel = (slot: RescheduleCandidate): string => {
        const start = formatTime(slot.start, 'HH:mm')
        const end = formatTime(slot.end, 'HH:mm')
        // TODO remove those who rescheduled out and add those who rescheduled in
        return `${start} - ${end} Uhr in ${slot.room.label} (max: ${slot.members} Teilnehmer)`
    }

    modeLabel = (mode: ReschedulePickerMode): string => {
        switch (mode) {
            case 'create-custom':
                return 'Neuen Termin erstellen'
            case 'pick-available':
                return 'Aus verfügbaren Terminen wählen'
            default:
                return ''
        }
    }

    reschedulePickerModeDidChange = (mode: ReschedulePickerMode) =>
        this.resetSlotPickerControls()

    private createProtocol = (room: string, date: Date, start: Time, end: Time, reason: RescheduleReason): ReportCardRescheduledProtocol =>
        ({
            reportCardEntry: this.reportCardEntry().id,
            reason: reason,
            room: room,
            date: format(date, 'yyyy-MM-dd'),
            start: formatTime(start, 'HH:mm:ss'),
            end: formatTime(end, 'HH:mm:ss')
        })

    // not bound to the dialog's lifetime: closing the dialog must not abort a pending reschedule request
    private reschedule = (protocol: ReportCardRescheduledProtocol) =>
        subscribe(
            this.rescheduleService.create(this.reportCardEntry().labwork.course, protocol),
            res => this.dialogRef.close(res)
        )

    private resetSlotPickerControls = () =>
        resetControl(this.slotPickerControl)

    private isSameDate = (lhs: Date, rhs: Date) =>
        lhs.getMonth() === rhs.getMonth() && lhs.getDate() === rhs.getDate()

    private reportCardEntry = () => this.payload[0]

    private fetchRescheduleCandidates = () => {
        const labwork = this.reportCardEntry().labwork

        const filterPastDates = (xs: RescheduleCandidate[]) =>
            xs.filter(x => isInThePast(x.date))

        subscribe(
            this.reportCardEntryService.rescheduleCandidates(labwork.course, labwork.semester)
                .pipe(takeUntilDestroyed(this.destroyRef)),
            xs => this.rescheduleCandidates.set(filterPastDates(xs))
        )
    }
}
