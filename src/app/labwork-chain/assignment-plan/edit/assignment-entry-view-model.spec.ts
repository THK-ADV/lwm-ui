import {AssignmentEntry, sortedByEntryTypes} from '../../../models/assignment-plan.model'
import {DialogMode} from '../../../shared-dialogs/dialog.mode'
import {assignmentEntryFormPayload} from './assignment-entry-view-model'

it('sorts and edits a plan without leaking unsaved changes into the original entry', () => {
    const entry: AssignmentEntry = {
        labwork: 'lab', id: 'a', index: 1, duration: 1, label: 'Old',
        types: [{entryType: 'Testat'}, {entryType: 'Anwesenheitspflichtig'}]
    }
    const row = sortedByEntryTypes(entry)
    expect(row.types.map(t => t.entryType)).toEqual(['Anwesenheitspflichtig', 'Testat'])
    const dialog = assignmentEntryFormPayload(DialogMode.edit, row, row.index)
    const update = dialog.makeProtocol([
        {attr: 'label', value: 'New'}, {attr: 'duration', value: 2},
        {attr: 'bonus', value: true}, {attr: 'certificate', value: false}
    ])
    expect(update).toEqual({...entry, label: 'New', duration: 2, types: [{entryType: 'Anwesenheitspflichtig'}, {entryType: 'Bonus'}]})
    expect(row.types.map(t => t.entryType)).toEqual(['Anwesenheitspflichtig', 'Testat'])
    expect(entry.types.map(t => t.entryType)).toEqual(['Testat', 'Anwesenheitspflichtig'])
    expect(row.label).toBe('Old')
})
