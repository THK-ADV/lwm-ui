import {AssignmentEntry, sortedByEntryTypes} from '../../models/assignment-plan.model'
import {DialogMode} from '../../shared-dialogs/dialog.mode'
import {assignmentEntryFormPayload} from './assignment-entry-view-model'

it('sorts and edits a plan without leaking unsaved changes into the original entry', () => {
    const entry: AssignmentEntry = {
        id: 'a',
        index: 1,
        duration: 1,
        label: 'Old',
        types: [{entryType: 'Testat'}, {entryType: 'Anwesenheitspflichtig'}]
    }
    const row = sortedByEntryTypes(entry)
    expect(row.types.map(t => t.entryType)).toEqual(['Anwesenheitspflichtig', 'Testat'])
    const dialog = assignmentEntryFormPayload(DialogMode.edit, {...row, labwork: 'lab'}, row.index)
    dialog.formGroup.patchValue({label: 'New', duration: 2, bonus: true, certificate: false})
    const update = dialog.makeProtocol()
    expect(update).toEqual({
        ...entry,
        labwork: 'lab',
        label: 'New',
        duration: 2,
        types: [{entryType: 'Anwesenheitspflichtig'}, {entryType: 'Bonus'}]
    })
    expect(row.types.map(t => t.entryType)).toEqual(['Anwesenheitspflichtig', 'Testat'])
    expect(entry.types.map(t => t.entryType)).toEqual(['Testat', 'Anwesenheitspflichtig'])
    expect(row.label).toBe('Old')
})
