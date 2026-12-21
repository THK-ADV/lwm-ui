import {User} from './user.model'

export interface LabworkApplicationProtocol {
    labwork: string
    applicant: string
    friends: string[]
}

export interface LabworkApplicationJSON {
    applicant: User
    friends: Pick<User, 'id' | 'campusId'>[]
    lastModified: string
    id: string
}

export type LabworkApplication = Omit<LabworkApplicationJSON, 'lastModified'> & {lastModified: Date}
