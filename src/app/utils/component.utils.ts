import {hasCampusId, User} from '../models/user.model'

export const makePath = (resource: string, courseId: string, labworkId?: string): string =>
    `courses/${courseId}${labworkId ? `/labworks/${labworkId}` : ''}/${resource}`

export const formatUser = (user: User): string =>
    hasCampusId(user.campusId) ? `${fullUserName(user)} (${user.campusId})` : fullUserName(user)

export const fullUserName = (user: User): string => `${user.lastname}, ${user.firstname}`

export const getInitials = (user?: User): string => {
    if (user) {
        return user.firstname.substring(0, 1).toUpperCase() + user.lastname.substring(0, 1).toUpperCase()
    } else {
        return 'n.a'
    }
}
