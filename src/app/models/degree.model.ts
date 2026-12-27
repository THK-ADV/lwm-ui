export interface Degree {
    label: string
    abbreviation: string
    id: string
}

export type DegreeProtocol = Omit<Degree, 'id'>
