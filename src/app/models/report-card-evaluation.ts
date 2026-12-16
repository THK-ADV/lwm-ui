import {EntryType} from './assignment-plan.model'
import {User} from './user.model'
import {ExplicitEvaluationKind} from '../services/lwm.service'

export type EvaluationProperty = 'bool' | 'int'

export const allPropertyTypes = (): Array<EvaluationProperty> => ['bool', 'int']

export interface ReportCardEvaluationPattern {
    labwork: string
    entryType: EntryType
    min: number
    property: EvaluationProperty
    id: string
}

export type ReportCardEvaluationPatternProtocol = Omit<ReportCardEvaluationPattern, 'id'>

/** The result of a student in a labwork. Set by hand, it says which way. */
export interface ReportCardEvaluationJSON {
    student: User
    passed: boolean
    kind: ExplicitEvaluationKind | null
    lastModified: string
}

export type ReportCardEvaluation = Omit<ReportCardEvaluationJSON, 'lastModified'> & {lastModified: Date}
