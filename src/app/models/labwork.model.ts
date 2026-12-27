import {Semester, SemesterJSON} from './semester.model'
import {CourseRef} from './course.model'
import {Degree} from './degree.model'

export interface LabworkProtocol {
    label: string
    description: string
    semester: string
    course: string
    degree: string
    subscribable: boolean
    published: boolean
}

export interface LabworkAtom {
    label: string
    description: string
    semester: Semester
    course: CourseRef
    degree: Degree
    subscribable: boolean
    published: boolean
    id: string
}

export interface LabworkAtomJSON extends Omit<LabworkAtom, 'semester'> {
    semester: SemesterJSON
}
