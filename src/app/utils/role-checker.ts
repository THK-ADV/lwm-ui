import {AuthorityAtom} from '../models/authority.model'
import {UserRole} from '../models/role.model'

export const isAdmin = (authorities: Readonly<AuthorityAtom[]>): boolean =>
    authorities.some(a => !a.course && a.role.label === UserRole.admin)

export const hasCourseRole = (
    authorities: Readonly<AuthorityAtom[]>,
    courseId: string,
    ...roles: UserRole[]
): boolean => authorities.some(a => a.course?.id === courseId && roles.some(role => role === a.role.label))
