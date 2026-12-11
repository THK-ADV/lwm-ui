import { Component, OnInit, effect, input, viewChild } from "@angular/core";
import { FullCalendarComponent, FullCalendarModule } from "@fullcalendar/angular";
import { CalendarOptions } from "@fullcalendar/core";
import { calendarPlugins } from "../../utils/calendar-plugins";
import { LabworkAtom } from "../../models/labwork.model";
import { TimetableAtom } from "../../models/timetable";
import {
  CalendarView,
  makeBlacklistEvents,
  ScheduleEntryEvent,
  scheduleEntryEventTitleShort,
  ScheduleEntryProps,
} from "../schedule/view/schedule-view-model";

@Component({
    selector: "lwm-abstract-schedule-view",
    templateUrl: "./abstract-schedule-view.component.html",
    styleUrls: ["./abstract-schedule-view.component.scss"],
    imports: [FullCalendarModule]
})
export class AbstractScheduleViewComponent implements OnInit {
  readonly labwork = input.required<Readonly<LabworkAtom>>();
  readonly timetable = input.required<Readonly<TimetableAtom>>();

  readonly dates = input.required<ScheduleEntryEvent<ScheduleEntryProps>[]>();

  readonly calendar = viewChild.required<FullCalendarComponent>("calendar");

  allDates: ScheduleEntryEvent<ScheduleEntryProps>[] = [];

  calendarOptions: CalendarOptions = {
    plugins: calendarPlugins,
    initialView: "dayGridMonth",
    locale: "de",
    nowIndicator: true,
    weekends: false,
    firstDay: 1,
    headerToolbar: {
      left: "month, list, labworkStart",
      center: "title",
      right: "prev,next",
    },
    buttonText: { month: "Monat", list: "Liste" },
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
      this.allDates = this.dates().concat(
        makeBlacklistEvents(this.timetable().localBlacklist)
      );
      this.calendarOptions.events = this.allDates;
    });
  }

  ngOnInit() {
    this.calendarOptions.customButtons = {
      labworkStart: {
        text: "Praktikumsbeginn",
        click: this.showLabworkStartDate,
      },
      month: { text: "Monat", click: this.showMonthView },
      list: { text: "Liste", click: this.showListView },
    };
    this.calendarOptions.validRange = {
      start: this.labwork().semester.start,
      end: this.labwork().semester.end,
    };
    this.calendarOptions.initialDate = this.timetable().start;
  }

  showLabworkStartDate = () =>
    this.calendar().getApi().gotoDate(this.timetable().start);

  showMonthView = () => {
    this.updateTitle("month");
    this.calendar().getApi().changeView("dayGridMonth");
  };

  showListView = () => {
    this.updateTitle("list");
    this.calendar().getApi().changeView("listWeek");
  };

  private updateTitle = (view: CalendarView) => {
    this.allDates = this.allDates.map((d) => {
      const copy = { ...d };

      if (copy.extendedProps) {
        copy.title = scheduleEntryEventTitleShort(view, copy.extendedProps);
      }

      return copy;
    });
    this.calendarOptions.events = this.allDates;
  };
}
