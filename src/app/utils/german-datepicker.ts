import {FactoryProvider} from '@angular/core'
import {MatDatepickerIntl} from '@angular/material/datepicker'

export const germanDatepicker: FactoryProvider = {
    provide: MatDatepickerIntl,
    useFactory: () =>
        Object.assign(new MatDatepickerIntl(), {
            calendarLabel: 'Kalender',
            openCalendarLabel: 'Kalender öffnen',
            closeCalendarLabel: 'Kalender schließen',
            prevMonthLabel: 'Vorheriger Monat',
            nextMonthLabel: 'Nächster Monat',
            prevYearLabel: 'Vorheriges Jahr',
            nextYearLabel: 'Nächstes Jahr',
            prevMultiYearLabel: 'Vorherige 24 Jahre',
            nextMultiYearLabel: 'Nächste 24 Jahre',
            switchToMonthViewLabel: 'Datum wählen',
            switchToMultiYearViewLabel: 'Monat und Jahr wählen'
        } satisfies Partial<MatDatepickerIntl>)
}
