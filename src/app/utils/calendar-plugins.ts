import {afterRenderEffect, Signal} from '@angular/core'
import {FullCalendarComponent} from '@fullcalendar/angular'
import {CalendarOptions} from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'

export const calendarPlugins = [dayGridPlugin, interactionPlugin, timeGridPlugin, listPlugin]

// initialView only applies on mount. Keep the calendar's current date on subsequent view and width changes.
export function syncCalendarView(
    calendar: Signal<FullCalendarComponent>,
    view: Signal<'list' | 'month'>,
    phone: Signal<boolean>
) {
    afterRenderEffect(() => {
        const api = calendar().getApi()
        const target = view() === 'list' ? (phone() ? 'listMonth' : 'listWeek') : 'dayGridMonth'
        if (api.view.type !== target) api.changeView(target)
    })
}

// FullCalendar excludes the end, but the last day belongs to the semester.
export const semesterRange = (start: Date, end: Date) => ({
    start,
    end: new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1)
})

// Phones scroll the page instead of a calendar inside of it.
export const phoneCalendar: CalendarOptions = {
    height: 'auto',
    weekNumbers: false,
    dayHeaderFormat: {weekday: 'short'}
}

export const wideCalendar: CalendarOptions = {
    height: undefined,
    weekNumbers: true,
    dayHeaderFormat: {weekday: 'long'}
}

export const noEventsText = 'Keine Termine in diesem Zeitraum'
