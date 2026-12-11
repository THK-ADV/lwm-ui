import {
  Component,
  OnInit,
  effect,
  input,
  output,
  viewChild
} from "@angular/core";
import {
  CalendarView,
  ScheduleEntryEvent,
} from "../../labwork-chain/schedule/view/schedule-view-model";

import { FullCalendarComponent, FullCalendarModule } from "@fullcalendar/angular";
import { CalendarOptions } from "@fullcalendar/core";
import { calendarPlugins } from "../../utils/calendar-plugins";
import { Semester } from "../../models/semester.model";
import { minBy } from "../../utils/functions";

@Component({
    selector: "lwm-dashboard-calendar",
    templateUrl: "./dashboard-calendar.component.html",
    styleUrls: ["./dashboard-calendar.component.scss"],
    imports: [FullCalendarModule]
})
export class DashboardCalendarComponent<A> implements OnInit {
  readonly eventTitleFor = input.required<(view: CalendarView, e: Readonly<ScheduleEntryEvent<A>>) => string>();
  readonly semester = input.required<Semester>();
  readonly startAtToday = input.required<boolean>();

  readonly scheduleEntryEvents = input.required<ScheduleEntryEvent<A>[]>();

  readonly eventClickEmitter = output<ScheduleEntryEvent<A>>();

// erased generic type parameter to any due to compiler limitations
  allDates: ScheduleEntryEvent<any>[] = [];

  readonly calendar = viewChild.required<FullCalendarComponent>("calendar");

  calendarOptions: CalendarOptions = {
    plugins: calendarPlugins,
    initialView: "dayGridMonth",
    locale: "de",
    editable: true,
    nowIndicator: false,
    weekends: false,
    firstDay: 1,
    headerToolbar: {
      left: "month list today",
      center: "title",
      right: "prev next",
    },
    dayHeaderFormat: { weekday: "long" },
    eventTimeFormat: {
      hour: "2-digit",
      minute: "2-digit",
      omitZeroMinute: false,
      meridiem: false,
    },
    weekNumbers: true,
  };

  constructor() {
    effect(() => {
      this.allDates = this.scheduleEntryEvents();
      this.calendarOptions.events = this.allDates;
    });
  }

  ngOnInit(): void {
    this.calendarOptions.customButtons = {
      today: { text: "Heute", click: this.goToToday },
      month: { text: "Monat", click: this.showMonthView },
      list: { text: "Liste", click: this.showListView },
    };
    this.calendarOptions.validRange = {
      start: this.semester().start,
      end: this.semester().end,
    };
    this.calendarOptions.initialDate = this.startDate();
    this.calendarOptions.eventClick = (arg) => {
      const event = arg.event as ScheduleEntryEvent<any>;
      this.eventClickEmitter.emit(event);
    };
  }

  goToToday = () => {
    this.calendar().getApi().gotoDate(new Date());
  };

  showMonthView = () => {
    this.updateTitle("month");
    this.calendar().getApi().changeView("dayGridMonth");
  };

  showListView = () => {
    this.updateTitle("list");
    this.calendar().getApi().changeView("listWeek");
  };

  private startDate = (): Date => {
    if (this.startAtToday()) {
      return new Date();
    }

    const min = minBy(
      this.scheduleEntryEvents(),
      (lhs, rhs) => lhs.start.getTime() < rhs.start.getTime()
    )?.start;
    return min ?? new Date();
  };

  private updateTitle = (view: CalendarView) => {
    this.allDates = this.allDates.map((d) => ({
      ...d,
      title: this.eventTitleFor()(view, d),
    }));
    this.calendarOptions.events = this.allDates;
  };
}
