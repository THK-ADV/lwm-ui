import {Injectable, inject} from '@angular/core'
import {Observable} from 'rxjs'
import {Room, RoomProtocol} from '../models/room.model'
import {HttpService} from './http.service'

@Injectable({
    providedIn: 'root'
})
export class RoomService {
    private http = inject(HttpService)

    private path = 'rooms'

    getAll = (): Observable<Room[]> => this.http.getAll(this.path)

    delete = (id: string): Observable<Room> => this.http.deleteById(this.path, id)

    create = (room: RoomProtocol): Observable<Room> => this.http.create(this.path, room)

    update = (room: RoomProtocol, id: string): Observable<Room> => this.http.putById(this.path, id, room)
}
