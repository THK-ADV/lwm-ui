import {Degree} from './degree.model'

export interface User {
    systemId: string
    lastname: string
    firstname: string
    id: string
}

export interface Employee extends User {
    email: string
}

export interface Lecturer extends User {
    email: string
}

export interface StudentAtom extends User {
    email: string
    registrationId: String
    enrollment: Degree
}

export interface Student extends User {
    email: string
    registrationId: String
    enrollment: String
}
