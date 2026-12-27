import {hasCampusId, User} from '../models/user.model'

export const makePath = (resource: string, courseId: string, labworkId?: string): string =>
    `courses/${courseId}${labworkId ? `/labworks/${labworkId}` : ''}/${resource}`

export const formatUser = (user: User): string =>
    hasCampusId(user.campusId) ? `${fullUserName(user)} (${user.campusId})` : fullUserName(user)

export const fullUserName = (user: User): string => `${user.lastname}, ${user.firstname}`

export const getInitials = (user: User): string => (user.firstname.charAt(0) + user.lastname.charAt(0)).toUpperCase()
