import {AssignmentEntryProtocol, EntryType} from '../../../models/assignment-plan.model'
import {DialogMode, dialogSubmitTitle, dialogTitle} from '../../../shared-dialogs/dialog.mode'
import {FormPayload} from '../../../shared-dialogs/create-update/create-update-dialog.component'
import {FormInputString} from '../../../shared-dialogs/forms/form.input.string'
import {FormInputBoolean} from '../../../shared-dialogs/forms/form.input.boolean'
import {FormInputNumber} from '../../../shared-dialogs/forms/form.input.number'

export const assignmentEntryProtocol = (labwork: string): AssignmentEntryProtocol => ({
    labwork,
    label: '',
    duration: 1,
    types: [{entryType: 'Anwesenheitspflichtig'}]
})

const options = [
    {formControlName: 'certificate', displayTitle: 'Testat', entryType: 'Testat'},
    {formControlName: 'bonus', displayTitle: 'Bonusleistung', entryType: 'Bonus'},
    {formControlName: 'supplement', displayTitle: 'Zusatzleistung', entryType: 'Zusatzleistung'}
] as const

export const assignmentEntryFormPayload = <P extends AssignmentEntryProtocol>(
    mode: DialogMode,
    entry: P,
    index: number
): FormPayload<P> => ({
    headerTitle: dialogTitle(mode, `Eintrag ${index + 1}`),
    submitTitle: dialogSubmitTitle(mode),
    data: [
        {formControlName: 'label', displayTitle: 'Bezeichnung', isDisabled: false, data: new FormInputString(entry.label)},
        ...options.map(({formControlName, displayTitle, entryType}) => ({
            formControlName, displayTitle, isDisabled: false,
            data: new FormInputBoolean(entry.types.some(type => type.entryType === entryType))
        })),
        {formControlName: 'duration', displayTitle: 'Gruppenrotation', isDisabled: false, data: new FormInputNumber(entry.duration)}
    ],
    makeProtocol: output => {
        const updated = {...entry, types: [...entry.types]}
        for (const {attr, value} of output) {
            if (attr === 'label') updated.label = String(value)
            else if (attr === 'duration') updated.duration = Number(value)
            else {
                const entryType: EntryType | undefined = options.find(o => o.formControlName === attr)?.entryType
                if (!entryType) continue
                if (!value) updated.types = updated.types.filter(t => t.entryType !== entryType)
                else if (!updated.types.some(t => t.entryType === entryType)) updated.types.push({entryType})
            }
        }
        return updated
    }
})
