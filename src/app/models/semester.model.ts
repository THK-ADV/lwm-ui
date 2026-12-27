type SemesterDates = 'start' | 'end' | 'examStart'

export type Semester = Omit<SemesterJSON, SemesterDates> & Record<SemesterDates, Date>

export interface SemesterProtocol {
    label: string
    abbreviation: string
    start: string
    end: string
    examStart: string
}

export interface SemesterJSON extends SemesterProtocol {
    id: string
}
