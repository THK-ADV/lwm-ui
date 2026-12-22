import {EntryType} from './assignment-plan.model'
import {User} from './user.model'

/** At least `min` passed entries of a type, or points for the type `Bonus`. */
export interface EvaluationRule {
    entryType: EntryType
    min: number
    /** The appointments that count by their `index`. Without it, all of them count. */
    entries?: number[]
    /** Appointments without a `Testat` whose attendance counts as one. Only for the type `Testat`. */
    attendanceEntries?: number[]
}

/** An appointment of the report cards. */
export interface EvaluationEntry {
    index: number
    label: string
    types: EntryType[]
}

/** The rules for passing a labwork and the appointments they can refer to. */
export interface LabworkRules {
    id: string
    label: string
    rules: EvaluationRule[]
    entries: EvaluationEntry[]
}

/** What an evaluation of a labwork with certain rules would change. */
export interface EvaluationPreview {
    labwork: string
    /** Students with a report card. */
    students: number
    passed: number
    /** How many students meet each rule, in the order of the rules. */
    met: number[]
    /** Had no result so far. */
    added: {passed: number; failed: number}
    /** Failed so far, but meet the rules. */
    improved: User[]
    /** Passed so far, but do not meet the rules. Only overwriting takes that away. */
    revoked: User[]
    /** Decided by hand, which no evaluation changes. */
    explicit: number
    /** Everyone with a passed result so far. */
    alreadyPassed: number
}

export interface EvaluationResultJSON {
    student: User
    /** Null as long as there is no result. */
    passed: boolean | null
    /** Decided by hand. */
    explicit: boolean
    lastModified: string | null
}

export type EvaluationResult = Omit<EvaluationResultJSON, 'lastModified'> & {lastModified: Date | null}
