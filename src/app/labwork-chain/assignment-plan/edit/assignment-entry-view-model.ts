import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {dialogForm, numberField, textField, toggle} from '../../../shared-dialogs/forms/form.input'
import {AssignmentEntryProtocol, EntryType} from '../../../models/assignment-plan.model'

export const assignmentEntryProtocol = (labwork: string): AssignmentEntryProtocol => ({
    labwork,
    label: '',
    duration: 1,
    types: [{entryType: 'Anwesenheitspflichtig'}]
})

export function assignmentEntryFormPayload<P extends AssignmentEntryProtocol>(mode: DialogMode, entry: P, index: number) {
    const has = (type: EntryType) => entry.types.some(t => t.entryType === type)
    return dialogForm(mode, `Eintrag ${index + 1}`, {
        label: textField('Bezeichnung', entry.label),
        certificate: toggle('Testat', has('Testat')),
        bonus: toggle('Bonusleistung', has('Bonus')),
        supplement: toggle('Zusatzleistung', has('Zusatzleistung')),
        duration: numberField('Gruppenrotation', entry.duration)
    }, ({label, duration, certificate, bonus, supplement}) => {
        const types = new Set(entry.types.map(t => t.entryType))
        const set = (type: EntryType, enabled: boolean) => enabled ? types.add(type) : types.delete(type)
        set('Testat', certificate)
        set('Bonus', bonus)
        set('Zusatzleistung', supplement)
        return {...entry, label, duration, types: Array.from(types, entryType => ({entryType}))}
    })
}
