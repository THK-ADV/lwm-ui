import {Component, computed, ViewEncapsulation, inject, signal} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {
    MAT_DIALOG_DATA,
    MatDialog,
    MatDialogRef,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions
} from '@angular/material/dialog'
import {
    MatCalendarCellCssClasses,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatDatepicker
} from '@angular/material/datepicker'
import {ManagedReportCardEntry} from '../models/report-card-entry.model'
import {fullUserName} from '../utils/component.utils'
import {ReportCardEntryService, RescheduleCandidate} from '../services/report-card-entry.service'
import {DIALOG_WIDTH} from '../shared-dialogs/dialog-constants'
import {FormControl, FormGroup, Validators, ReactiveFormsModule} from '@angular/forms'
import {format, formatTime, LWMDateAdapter} from '../utils/lwmdate-adapter'
import {germanDatepicker} from '../utils/german-datepicker'
import {ReportCardRescheduledAtom, RescheduleReason} from '../models/report-card-rescheduled.model'
import {RescheduleService} from '../services/reschedule.service'
import {Time} from '../models/time.model'
import {Room} from '../models/room.model'
import {MatButton} from '@angular/material/button'
import {MatRadioGroup, MatRadioButton} from '@angular/material/radio'
import {MatOption} from '@angular/material/core'
import {MatSelect} from '@angular/material/select'
import {MatInput} from '@angular/material/input'
import {MatError, MatFormField, MatHint, MatLabel, MatSuffix} from '@angular/material/form-field'
import {AsyncPipe} from '@angular/common'
import {catchError, of} from 'rxjs'
import {RoomService} from '../services/room.service'

const timeControl = () =>
    new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)]
    })

function sameDay(a: Date, b: Date) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

@Component({
    selector: 'lwm-reschedule',
    templateUrl: './reschedule.component.html',
    styleUrls: ['./reschedule.component.scss'],
    providers: [LWMDateAdapter.defaultProviders(), germanDatepicker],
    encapsulation: ViewEncapsulation.None,
    imports: [
        MatDialogTitle,
        ReactiveFormsModule,
        AsyncPipe,
        MatDialogContent,
        MatFormField,
        MatHint,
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
        MatError,
        MatDialogActions,
        MatButton
    ]
})
export class RescheduleComponent {
    private readonly dialogRef = inject<MatDialogRef<RescheduleComponent, ReportCardRescheduledAtom>>(MatDialogRef)
    private readonly service = inject(RescheduleService)
    private readonly entry = inject<ManagedReportCardEntry>(MAT_DIALOG_DATA)
    private readonly labwork = this.entry.labwork
    private readonly candidates = toSignal(
        inject(ReportCardEntryService)
            .rescheduleCandidates(this.labwork.course, this.labwork.semester)
            .pipe(catchError(() => of([]))),
        {initialValue: []}
    )

    readonly title = `Termin ${this.entry.assignmentIndex + 1} (${this.entry.label}) von ${fullUserName(this.entry.student)} verschieben`
    readonly reasons: RescheduleReason[] = [
        'Krankheit',
        'Terminkollision',
        'Erneuter Versuch',
        'Defizit',
        'Privat',
        'Sonstiges'
    ]
    readonly rooms = inject(RoomService).getAll()

    readonly form = new FormGroup({
        date: new FormControl<Date | null>(null, Validators.required),
        reason: new FormControl<RescheduleReason | null>(null, Validators.required)
    })
    readonly custom = new FormGroup({
        start: timeControl(),
        end: timeControl(),
        room: new FormControl<Room | null>(null, Validators.required)
    })
    readonly slot = new FormControl<RescheduleCandidate | null>(null, Validators.required)
    readonly mode = signal<'pick' | 'custom' | undefined>(undefined)
    private readonly date = toSignal(this.form.controls.date.valueChanges)
    readonly slots = computed(() => {
        const date = this.date()
        return date ? this.available().filter(slot => sameDay(slot.date, date)) : []
    })
    protected readonly available = computed(() => {
        const now = new Date()
        return this.candidates().filter(slot => slot.end.at(slot.date) > now)
    })

    static instance(dialog: MatDialog, entry: ManagedReportCardEntry) {
        return dialog.open<RescheduleComponent, ManagedReportCardEntry, ReportCardRescheduledAtom>(
            RescheduleComponent,
            {minWidth: DIALOG_WIDTH, data: entry}
        )
    }

    dateCSSClass = (date: Date): MatCalendarCellCssClasses =>
        this.available().some(slot => sameDay(slot.date, date)) ? 'reschedule-available' : ''

    selectMode(mode?: 'pick' | 'custom') {
        this.mode.set(mode)
        this.slot.reset()
        this.custom.reset()
    }

    onCancel() {
        this.dialogRef.close()
    }

    onSubmit() {
        const {date, reason} = this.form.getRawValue()
        if (!date || !reason) return

        const selected = this.slots().length ? this.mode() : 'custom'
        if (!selected) return
        const slot = selected === 'pick' ? this.slot.value : this.customSlot()
        if (!slot) return

        // Complete the write even if the dialog is dismissed in the meantime.
        this.service
            .create(this.labwork.course, {
                reportCardEntry: this.entry.id,
                reason,
                room: slot.room.id,
                date: format(date, 'yyyy-MM-dd'),
                start: formatTime(slot.start),
                end: formatTime(slot.end)
            })
            .subscribe(result => this.dialogRef.close(result))
    }

    private customSlot() {
        this.custom.markAllAsTouched()
        const {room, start, end} = this.custom.getRawValue()
        if (!room || this.custom.invalid) return
        return {room, start: Time.fromTimeString(start), end: Time.fromTimeString(end)}
    }

    slotLabel = (slot: RescheduleCandidate): string => {
        const start = formatTime(slot.start, 'HH:mm')
        const end = formatTime(slot.end, 'HH:mm')
        // TODO remove those who rescheduled out and add those who rescheduled in
        return `${start} - ${end} Uhr in ${slot.room.label} (max: ${slot.members} Teilnehmer)`
    }
}
