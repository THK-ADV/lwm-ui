export interface User {
    campusId: string
    lastname: string
    firstname: string
    id: string
}

// Historical accounts without a CampusID have a placeholder, never a usable login.
export const hasCampusId = (id: string | undefined): id is string => !!id && id !== '???'

export function campusIdFromToken(token: Record<string, unknown> | undefined): string | undefined {
    const value = token?.['preferred_username']
    const id = typeof value === 'string' ? value.trim().toLowerCase() : undefined
    return hasCampusId(id) ? id : undefined
}

export interface Lecturer extends User {
    email: string
}
