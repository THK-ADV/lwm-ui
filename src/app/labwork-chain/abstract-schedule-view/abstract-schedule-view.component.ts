import { Component, computed, input, signal, viewChild, ChangeDetectionStrategy } from "@angular/core";
import { FullCalendarComponent, FullCalendarModule } from "@fullcalendar/angular";
import { CalendarOptions, CustomButtonInput } from "@fullcalendar/core";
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

// options which never change. their references stay the same, so FullCalendar won't reset them
const staticCalendarOptions: CalendarOptions = {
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

@Component({
    selector: "lwm-abstract-schedule-view",
    templateUrl: "./abstract-schedule-view.component.html",
    styleUrls: ["./abstract-schedule-view.component.scss"],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FullCalendarModule]
})
export class AbstractScheduleViewComponent {
  readonly labwork = input.required<Readonly<LabworkAtom>>();
  readonly timetable = input.required<Readonly<TimetableAtom>>();

  readonly dates = input.required<ScheduleEntryEvent<ScheduleEntryProps>[]>();

  readonly calendar = viewChild.required<FullCalendarComponent>("calendar");

  // the view chosen via the custom month/list buttons. undefined keeps the titles provided by the caller
  private readonly titleView = signal<CalendarView | undefined>(undefined);

  readonly allDates = computed<ScheduleEntryEvent<ScheduleEntryProps>[]>(() => {
    const view = this.titleView();
    const dates: ScheduleEntryEvent<ScheduleEntryProps>[] = this.dates().concat(
      makeBlacklistEvents(this.timetable().localBlacklist)
    );

    return view ? dates.map((d) => this.withTitle(view, d)) : dates;
  });

  // kept in its own computed, so that the reference only changes if the labwork changes
  private readonly validRange = computed(() => ({
    start: this.labwork().semester.start,
    end: this.labwork().semester.end,
  }));

  private readonly customButtons: Record<string, CustomButtonInput> = {
    labworkStart: {
      text: "Praktikumsbeginn",
      click: () => this.showLabworkStartDate(),
    },
    month: { text: "Monat", click: () => this.showMonthView() },
    list: { text: "Liste", click: () => this.showListView() },
  };

  // FullCalendar diffs each option by reference in ngDoCheck. Thus, only the events
  // should change if the dates or the title view change
  readonly calendarOptions = computed<CalendarOptions>(() => ({
    ...staticCalendarOptions,
    customButtons: this.customButtons,
    validRange: this.validRange(),
    initialDate: this.timetable().start,
    events: this.allDates(),
  }));

  showLabworkStartDate = () =>
    this.calendar().getApi().gotoDate(this.timetable().start);

  showMonthView = () => {
    this.titleView.set("month");
    this.calendar().getApi().changeView("dayGridMonth");
  };

  showListView = () => {
    this.titleView.set("list");
    this.calendar().getApi().changeView("listWeek");
  };

  private withTitle = (
    view: CalendarView,
    d: ScheduleEntryEvent<ScheduleEntryProps>
  ): ScheduleEntryEvent<ScheduleEntryProps> => {
    const copy = { ...d };

    if (copy.extendedProps) {
      copy.title = scheduleEntryEventTitleShort(view, copy.extendedProps);
    }

    return copy;
  };
}
