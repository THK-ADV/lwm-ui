import {User} from './user.model'
import {Role} from './role.model'
import {CourseRef} from './course.model'

export interface AuthorityAtom {
    user: User
    role: Pick<Role, 'label'>
    course?: CourseRef
    id: string
}

export interface AuthorityProtocol {
    user: string
    role: string
}
