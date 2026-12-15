import {AuthorityAtom} from '../models/authority.model'
import {UserRole} from '../models/role.model'

export const hasAnyRole = (authorities: Readonly<AuthorityAtom[]>, ...roles: UserRole[]): boolean =>
    authorities.some(a => roles.some(role => role === a.role.label))

export const isAdmin = (authorities: Readonly<AuthorityAtom[]>): boolean =>
    hasAnyRole(authorities, UserRole.admin)

export const isCourseManager = (authorities: Readonly<AuthorityAtom[]>, courseId: string): boolean =>
    authorities.some(a => a.course?.id === courseId && a.role.label === UserRole.courseManager)
