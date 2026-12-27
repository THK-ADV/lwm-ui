export interface Room {
    readonly label: string
    readonly description: string
    readonly capacity: number
    readonly id: string
}

export type RoomProtocol = Omit<Room, 'id'>
