import { Component, OnInit, computed, effect, input, ChangeDetectionStrategy } from '@angular/core'
import { LWMDateAdapter } from '../../utils/lwmdate-adapter'
import { LabworkAtom } from '../../models/labwork.model'
import { TimetableAtom } from '../../models/timetable'

import {
  CalendarEvent,
  isValidTimetableEntry,
  makeCalendarEvents,
} from '../timetable/timetable-view-model'
import { FormControl, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms'
import { color } from '../../utils/colors'
import {
  calculateWorkload,
  SupervisorWorkload,
} from './abstract-timetable-view-model'
import {
  AllowFunc,
  CalendarOptions,
  DateSelectArg,
  EventApi,
  EventClickArg,
  EventDropArg,
} from '@fullcalendar/core'
import { EventResizeDoneArg } from '@fullcalendar/interaction'
import { calendarPlugins } from '../../utils/calendar-plugins'
import { FullCalendarModule } from '@fullcalendar/angular';
import { MatDatepickerInput, MatDatepickerToggle, MatDatepicker } from '@angular/material/datepicker';
import { MatInput } from '@angular/material/input';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { AbstractHeaderComponent } from '../../abstract-header/abstract-header.component';

// options which never change. their references stay the same, so FullCalendar won't reset them
const staticCalendarOptions: CalendarOptions = {
  plugins: calendarPlugins,
  initialView: 'timeGridWeek',
  locale: 'de',
  weekends: false,
  nowIndicator: false,
  allDaySlot: false,
  dayHeaderFormat: { weekday: 'long' },
  slotDuration: '00:15:00',
  slotLabelInterval: { hours: 1 },
  slotEventOverlap: false,
  slotMinTime: '08:00:00',
  slotMaxTime: '22:00:00',
  headerToolbar: false,
  selectable: true,
  selectMirror: true,
  selectMinDistance: 10,
  eventColor: color('primary'),
  eventTextColor: '#ffffff',
  unselectCancel: '.unselectable',
}

@Component({
    selector: 'lwm-abstract-timetable-view',
    templateUrl: './abstract-timetable-view.component.html',
    styleUrls: ['./abstract-timetable-view.component.scss'],
    providers: LWMDateAdapter.defaultProviders(),
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        AbstractHeaderComponent,
        ReactiveFormsModule,
        MatFormField,
        MatLabel,
        MatInput,
        MatDatepickerInput,
        MatDatepickerToggle,
        MatSuffix,
        MatDatepicker,
        FullCalendarModule,
    ]
})
export class AbstractTimetableViewComponent implements OnInit {
  // TODO draw timetable entries from labworks which take place in the same semester

  readonly labwork = input.required<Readonly<LabworkAtom>>()
  readonly canEdit = input<boolean>()

  readonly selectDate = input<(start: Date, end: Date) => void>()
  readonly clickEvent = input<(event: CalendarEvent) => void>()
  readonly dropEvent = input<(event: CalendarEvent) => void>()
  readonly resizeEvent = input<(event: CalendarEvent) => void>()
  readonly copyEvent = input<(event: CalendarEvent) => void>()

  readonly timetable = input.required<Readonly<TimetableAtom>>()

  readonly headerTitle = computed(() =>
    `${this.canEdit() ? 'Rahmenplanbearbeitung' : 'Rahmenplan'} für ${this.labwork().label}`
  )
  readonly formGroup: FormGroup

  readonly workloads = computed<SupervisorWorkload[]>(() =>
    calculateWorkload(this.timetable().entries).sort(
      (lhs, rhs) => lhs.workload - rhs.workload,
    )
  )

  // FullCalendar diffs each option by reference in ngDoCheck. The callbacks are stable
  // class members, thus only the events change if the timetable changes.
  // Note: makeCalendarEvents sorts the timetable entries in place. The event ids are indices
  // into this sorted array, which is relied upon by the edit component.
  readonly calendarOptions = computed<CalendarOptions>(() => {
    const canEdit = this.canEdit()
    const options: CalendarOptions = {
      ...staticCalendarOptions,
      editable: canEdit,
      events: makeCalendarEvents(this.timetable()),
    }

    if (canEdit) {
      options.selectAllow = this.onSelectAllow
      options.select = this.onSelect
      options.eventClick = this.onEventClick
      options.eventDrop = this.onEventDrop
      options.eventResize = this.onEventResize
    }

    return options
  })

  constructor() {
    this.formGroup = new FormGroup({
      start: new FormControl(
        { value: '', disabled: false },
        Validators.required,
      ),
    })

    effect(() => {
      const t = this.timetable()
      this.formGroup.controls.start.setValue(t.start, { emitEvent: false })
    })
  }

  ngOnInit() {
    if (this.canEdit()) {
      this.startDateControl().enable()
    } else {
      this.startDateControl().disable()
    }
  }

  private onSelectAllow: AllowFunc = (date, _) => {
    return isValidTimetableEntry(date.start, date.end)
  }

  private onSelect = (arg: DateSelectArg) => {
    this.selectDate()?.(arg.start, arg.end)
  }

  private onEventClick = (arg: EventClickArg) => {
    this.clickEvent()?.(this.toCalenderEvent(arg.event))
  }

  private onEventDrop = (arg: EventDropArg) => {
    if (arg.jsEvent.altKey) {
      this.copyEvent()?.(this.toCalenderEvent(arg.event))
      arg.revert
    } else {
      this.dropEvent()?.(this.toCalenderEvent(arg.event))
    }
  }

  private onEventResize = (arg: EventResizeDoneArg) => {
    const start = arg.event.start
    const end = arg.event.end

    if (!(start && end)) {
      return
    }

    if (!isValidTimetableEntry(start, end)) {
      arg.revert()
      return
    }

    this.resizeEvent()?.(this.toCalenderEvent(arg.event))
  }

  startDateControl = () => this.formGroup.controls.start

  toCalenderEvent = (e: EventApi): CalendarEvent => {
    const event: CalendarEvent = JSON.parse(JSON.stringify(e))
    event.start = new Date(event.start)
    event.end = new Date(event.end)
    return event
  }

  displayWorkload = ({ user, workload }: SupervisorWorkload) => {
    return `${user.lastname}, ${user.firstname} (${workload}h)`
  }
}