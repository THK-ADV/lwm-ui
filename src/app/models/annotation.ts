import {User} from './user.model'

export interface AnnotationAtom {
    author: User
    message: string
    lastModified: Date
    id: string
}
