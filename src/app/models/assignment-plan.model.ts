export interface AssignmentEntry extends Omit<AssignmentEntryProtocol, 'labwork'> {
    index: number
    id: string
}

export interface AssignmentEntryProtocol {
    labwork: string
    label: string
    types: AssignmentEntryType[]
    duration: number
}

export interface AssignmentEntryType {
    entryType: EntryType
}

export const allEntryTypes = ['Anwesenheitspflichtig', 'Testat', 'Bonus', 'Zusatzleistung'] as const
export type EntryType = (typeof allEntryTypes)[number]

export const entryTypeSortingF = (lhs: EntryType, rhs: EntryType): number =>
    allEntryTypes.indexOf(lhs) - allEntryTypes.indexOf(rhs)

export const sortedByEntryTypes = (entry: AssignmentEntry): AssignmentEntry => ({
    ...entry,
    types: [...entry.types].sort((a, b) => entryTypeSortingF(a.entryType, b.entryType))
})
