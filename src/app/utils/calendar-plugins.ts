import {afterRenderEffect, ElementRef, inject, Signal} from '@angular/core'
import {FullCalendarComponent} from '@fullcalendar/angular'
import {CalendarOptions} from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'

// Since FullCalendar v6 plugins are passed per calendar via `CalendarOptions.plugins`
// (the global `FullCalendarModule.registerPlugins` was removed).
export const calendarPlugins = [dayGridPlugin, interactionPlugin, timeGridPlugin, listPlugin]

// initialView only applies on mount. Keep the calendar's current date on subsequent view and width changes.
export function syncCalendarView(
    calendar: Signal<FullCalendarComponent>,
    view: Signal<'list' | 'month' | undefined>,
    phone: Signal<boolean>
) {
    fitCalendar(calendar)
    afterRenderEffect(() => {
        const api = calendar().getApi()
        const target = view() === 'list' ? (phone() ? 'listMonth' : 'listWeek') : 'dayGridMonth'
        if (api.view.type !== target) api.changeView(target)
    })
}

// FullCalendar only watches the window, but the sidebar changes the width as well.
export function fitCalendar(calendar: Signal<FullCalendarComponent>) {
    const host: HTMLElement = inject(ElementRef).nativeElement
    afterRenderEffect(onCleanup => {
        const api = calendar().getApi()
        if (!('ResizeObserver' in window)) return
        const observer = new ResizeObserver(() => api.updateSize())
        observer.observe(host)
        onCleanup(() => observer.disconnect())
    })
}

// Filled entries are easier to scan than the dots FullCalendar uses for a point in time.
export const eventDisplay = 'block'

export const headerToolbar = {start: 'title', center: '', end: 'today prev,next month,list'}

// The German locale of FullCalendar lacks the names of the arrows.
export const buttonHints = {prev: 'Zurück', next: 'Weiter'}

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
