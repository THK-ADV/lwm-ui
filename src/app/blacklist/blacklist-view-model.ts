import {DialogMode} from '../shared-dialogs/dialog.mode'
import {dateField, dialogForm, textField} from '../shared-dialogs/forms/form.input'
import {Blacklist, BlacklistProtocol} from '../models/blacklist.model'
import {format, formatTime} from '../utils/lwmdate-adapter'
import {Time} from '../models/time.model'
import {isFullDay} from '../labwork-chain/timetable-blacklists/timetable-blacklists-view-model'
import {TableHeaderColumn} from '../abstract-crud/abstract-crud.component'
import {BlacklistRangeProtocol} from '../services/blacklist.service'
import {propertyOf} from '../utils/functions'

export const localBlacklistsColumns = (): TableHeaderColumn[] => {
    return [
        ...globalBlacklistColumns(),
        {attr: 'start', title: 'Start'},
        {attr: 'end', title: 'Ende'}
    ]
}

export const globalBlacklistColumns = (): TableHeaderColumn[] => {
    return [
        {attr: 'label', title: 'Bezeichnung'},
        {attr: 'date', title: 'Datum'}
    ]
}

export const formatBlacklistTableEntry = (blacklist: Readonly<Blacklist>, attr: string): string => {
    const value = propertyOf(blacklist, attr)

    switch (attr) {
        case 'date':
            return format(value, 'dd.MM.yyyy')
        case 'start':
        case 'end':
            return isFullDay(blacklist) ? '-' : formatTime(value)
        default:
            return value
    }
}

export function blacklistForm(global: boolean, existing?: Blacklist, label = '') {
    const start = formatTime(existing?.start ?? Time.startOfTheDay())
    const end = formatTime(existing?.end ?? Time.endOfTheDay())
    return dialogForm(existing ? DialogMode.edit : DialogMode.create, global ? 'Globale Blacklist' : 'Lokale Blacklist', {
        label: textField('Bezeichnung', existing?.label ?? label),
        date: dateField('Datum', existing?.date, !!existing),
        ...global ? {} : {start: textField('Start', start), end: textField('Ende', end)}
    }, (values): BlacklistProtocol => ({
        label: values.label, date: format(values.date, 'yyyy-MM-dd'), global,
        start: global ? '00:00:00' : formatTime(Time.fromTimeString(values.start ?? start)),
        end: global ? '23:59:59' : formatTime(Time.fromTimeString(values.end ?? end))
    }))
}

export function blacklistRangeForm() {
    return dialogForm(DialogMode.create, 'Globale Blacklists', {
        label: textField('Bezeichnung'), start: dateField('Von'), end: dateField('Bis')
    }, ({label, start, end}): BlacklistRangeProtocol => ({
        label, start: format(start, 'yyyy-MM-dd'), end: format(end, 'yyyy-MM-dd')
    }))
}
