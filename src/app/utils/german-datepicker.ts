import {FactoryProvider} from '@angular/core'
import {MatDatepickerIntl} from '@angular/material/datepicker'

export const germanDatepicker: FactoryProvider = {
    provide: MatDatepickerIntl,
    useFactory: () => {
        const intl = new MatDatepickerIntl()
        intl.calendarLabel = 'Kalender'
        intl.openCalendarLabel = 'Kalender öffnen'
        intl.closeCalendarLabel = 'Kalender schließen'
        intl.prevMonthLabel = 'Vorheriger Monat'
        intl.nextMonthLabel = 'Nächster Monat'
        intl.prevYearLabel = 'Vorheriges Jahr'
        intl.nextYearLabel = 'Nächstes Jahr'
        intl.prevMultiYearLabel = 'Vorherige 24 Jahre'
        intl.nextMultiYearLabel = 'Nächste 24 Jahre'
        intl.switchToMonthViewLabel = 'Datum wählen'
        intl.switchToMultiYearViewLabel = 'Monat und Jahr wählen'
        intl.formatYearRangeLabel = (start, end) => `${start} bis ${end}`
        return intl
    }
}
