import {Lecturer} from './user.model'

export interface CourseAtom {
    label: string
    description: string
    abbreviation: string
    lecturer: Lecturer
    semesterIndex: number
    id: string
}

/** The part of a course that labworks and authorities refer to. */
export type CourseRef = Pick<CourseAtom, 'id' | 'abbreviation'>
