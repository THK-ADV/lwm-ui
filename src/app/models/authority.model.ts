import {Lecturer, User} from './user.model'
import {Role} from './role.model'
import {CourseRef} from './course.model'

export interface AuthorityAtom {
    user: User
    role: Pick<Role, 'label'>
    /** Only the user's own authorities name the lecturer, so that courses with the same abbreviation can be told apart. */
    course?: CourseRef & {lecturer?: Pick<Lecturer, 'lastname'>}
    id: string
}

export interface AuthorityProtocol {
    user: string
    role: string
}
