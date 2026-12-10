import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'

// Since FullCalendar v6 plugins are passed per calendar via `CalendarOptions.plugins`
// (the global `FullCalendarModule.registerPlugins` was removed).
export const calendarPlugins = [
    dayGridPlugin,
    interactionPlugin,
    timeGridPlugin,
    listPlugin,
]
