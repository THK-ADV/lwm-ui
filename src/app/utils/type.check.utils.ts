import {User} from '../models/user.model'
import {Role} from '../models/role.model'
import {Room} from '../models/room.model'

export const isUser = (any: any): any is User => any?.lastname !== undefined

export const isRole = (any: any): any is Role => any?.label !== undefined

export const isRoom = (any: any): any is Room => any?.capacity !== undefined
