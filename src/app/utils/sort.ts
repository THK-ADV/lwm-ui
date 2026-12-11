import {User} from '../models/user.model'

// MatTableDataSource sorting accessor which supports nested properties like 'semester.label'
export function nestedObjectSortingDataAccessor<T>(item: T, property: string): string | number {
    return property
        .split('.')
        .reduce<any>((object, key) => object?.[key], item)
}

export const compareUsers = (lhs: User, rhs: User): number =>
    lhs.lastname.localeCompare(rhs.lastname)
