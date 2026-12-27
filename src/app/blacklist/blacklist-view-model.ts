import {ValidatorFn} from '@angular/forms'
import {DialogMode} from '../shared-dialogs/dialog.mode'
import {dateField, dialogForm, textField, timeField} from '../shared-dialogs/forms/form.input'
import {Blacklist, BlacklistProtocol} from '../models/blacklist.model'
import {format, formatTime} from '../utils/lwmdate-adapter'
import {isFullDay, Time} from '../models/time.model'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {BlacklistRangeProtocol} from '../services/blacklist.service'

export const globalBlacklistColumns: TableHeaderColumn[] = [
    {attr: 'label', title: 'Bezeichnung'},
    {attr: 'date', title: 'Datum'}
]

export const localBlacklistsColumns: TableHeaderColumn[] = [
    ...globalBlacklistColumns,
    {attr: 'start', title: 'Start'},
    {attr: 'end', title: 'Ende'}
]

export const formatBlacklistTableEntry = (blacklist: Readonly<Blacklist>, attr: string): string => {
    switch (attr) {
        case 'date':
            return format(blacklist.date, 'dd.MM.yyyy')
        case 'start':
        case 'end':
            return isFullDay(blacklist) ? '-' : formatTime(blacklist[attr])
        default:
            return blacklist.label
    }
}

export const fullBlacklistLabel = (blacklist: Blacklist): string => {
    let str = `${blacklist.label} am ${format(blacklist.date, 'dd.MM.yyyy')}`

    if (!isFullDay(blacklist)) {
        str += ` von ${formatTime(blacklist.start)} - ${formatTime(blacklist.end)}`
    }

    return str
}

const parseTime = (value: string) => formatTime(Time.fromTimeString(value))

const endsAfterStart: ValidatorFn = ({value: {start, end}}) =>
    start && end && parseTime(end) <= parseTime(start) ? {end: 'Das Ende muss nach dem Start liegen.'} : null

export function blacklistForm(global: boolean, existing?: Blacklist, label = '') {
    // A global entry always blocks the whole day.
    const range = existing && !global ? existing : {start: Time.startOfDay, end: Time.endOfDay}
    const start = formatTime(range.start)
    const end = formatTime(range.end)
    return dialogForm(
        existing ? DialogMode.edit : DialogMode.create,
        global ? 'Globale Blacklist' : 'Lokale Blacklist',
        {
            label: textField('Bezeichnung', existing?.label ?? label),
            date: dateField('Datum', existing?.date, !!existing),
            ...(global ? {} : {start: timeField('Start', start), end: timeField('Ende', end)})
        },
        (values): BlacklistProtocol => ({
            label: values.label,
            date: format(values.date, 'yyyy-MM-dd'),
            global,
            start: parseTime(values.start ?? start),
            end: parseTime(values.end ?? end)
        }),
        endsAfterStart
    )
}

export function blacklistRangeForm() {
    return dialogForm(
        DialogMode.create,
        'Globale Blacklists',
        {
            label: textField('Bezeichnung'),
            start: dateField('Von'),
            end: dateField('Bis')
        },
        ({label, start, end}): BlacklistRangeProtocol => ({
            label,
            start: format(start, 'yyyy-MM-dd'),
            end: format(end, 'yyyy-MM-dd')
        })
    )
}
