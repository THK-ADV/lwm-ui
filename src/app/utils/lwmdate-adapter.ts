import {
    DateAdapter,
    MAT_DATE_FORMATS,
    MAT_DATE_LOCALE,
    MAT_NATIVE_DATE_FORMATS,
    MatDateFormats,
    NativeDateAdapter
} from '@angular/material/core'
import localDE from '@angular/common/locales/de'
import {formatDate, registerLocaleData} from '@angular/common'
import {Time} from '../models/time.model'
import {germanDatepicker} from './german-datepicker'
import {Injectable} from '@angular/core'

const dateFormats: MatDateFormats = {
    ...MAT_NATIVE_DATE_FORMATS,
    display: {
        ...MAT_NATIVE_DATE_FORMATS.display,
        dateInput: {day: '2-digit', month: '2-digit', year: 'numeric'}
    }
}

export type DateTimePattern = 'yyyy-MM-dd' | 'dd.MM.yyyy' | 'dd.MM.yyyy - HH:mm' | 'dd.MM'

export type TimePattern = 'HH:mm:ss' | 'HH:mm'

registerLocaleData(localDE, 'de')

export const format = (date: Date, pattern: DateTimePattern | TimePattern): string => formatDate(date, pattern, 'de')

const twoDigits = (n: number) => String(n).padStart(2, '0')

export function formatTime(time: Time, pattern: TimePattern = 'HH:mm:ss'): string {
    const hoursMinutes = `${twoDigits(time.hour)}:${twoDigits(time.minute)}`
    return pattern === 'HH:mm' ? hoursMinutes : `${hoursMinutes}:${twoDigits(time.seconds)}`
}

@Injectable()
export class LWMDateAdapter extends NativeDateAdapter {
    static defaultProviders = () => [
        {provide: MAT_DATE_LOCALE, useValue: 'de-DE'},
        {provide: DateAdapter, useClass: LWMDateAdapter},
        {provide: MAT_DATE_FORMATS, useValue: dateFormats},
        germanDatepicker
    ]

    // Not every browser knows the first day of the week of a locale.
    getFirstDayOfWeek = (): number => 1
}
