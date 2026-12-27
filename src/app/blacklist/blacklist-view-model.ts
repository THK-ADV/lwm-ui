import {DialogMode} from '../shared-dialogs/dialog.mode'
import {dateField, dialogForm, textField} from '../shared-dialogs/forms/form.input'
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

export function blacklistForm(global: boolean, existing?: Blacklist, label = '') {
    const start = formatTime(existing?.start ?? Time.startOfDay)
    const end = formatTime(existing?.end ?? Time.endOfDay)
    return dialogForm(
        existing ? DialogMode.edit : DialogMode.create,
        global ? 'Globale Blacklist' : 'Lokale Blacklist',
        {
            label: textField('Bezeichnung', existing?.label ?? label),
            date: dateField('Datum', existing?.date, !!existing),
            ...(global ? {} : {start: textField('Start', start), end: textField('Ende', end)})
        },
        (values): BlacklistProtocol => ({
            label: values.label,
            date: format(values.date, 'yyyy-MM-dd'),
            global,
            start: formatTime(global ? Time.startOfDay : Time.fromTimeString(values.start ?? start)),
            end: formatTime(global ? Time.endOfDay : Time.fromTimeString(values.end ?? end))
        })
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
