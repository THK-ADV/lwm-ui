import {User} from './user.model'

export interface GroupAtom {
    label: string
    members: User[]
    id: string
}
