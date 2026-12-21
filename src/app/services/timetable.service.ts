import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {makePath} from '../utils/component.utils'
import {BlacklistProtocol} from '../models/blacklist.model'
import {TimetableAtom, TimetableAtomJSON, TimetableProtocol} from '../models/timetable'
import {map} from 'rxjs/operators'
import {mapTimetableAtomJSON} from '../utils/http-utils'

@Injectable({
    providedIn: 'root'
})
export class TimetableService {
    private readonly http = inject(HttpService)

    private readonly path = (course: string) => makePath('timetables', course)

    /** The timetable of a labwork or null if there is none yet. */
    get = (courseId: string, labworkId: string): Observable<TimetableAtom | null> =>
        this.http
            .get<TimetableAtomJSON | null>(makePath('timetable', courseId, labworkId))
            .pipe(map(timetable => timetable && mapTimetableAtomJSON(timetable)))

    update = (courseId: string, id: string, body: TimetableProtocol): Observable<TimetableAtom> =>
        this.http
            .putById<TimetableProtocol, TimetableAtomJSON>(this.path(courseId), id, body)
            .pipe(map(mapTimetableAtomJSON))

    create = (courseId: string, body: TimetableProtocol): Observable<TimetableAtom> =>
        this.http
            .create<TimetableProtocol, TimetableAtomJSON>(this.path(courseId), body)
            .pipe(map(mapTimetableAtomJSON))

    /** Creates a local blacklist and adds it to the timetable. */
    addBlacklist = (courseId: string, timetableId: string, body: BlacklistProtocol): Observable<TimetableAtom> =>
        this.http
            .create<BlacklistProtocol, TimetableAtomJSON>(`${this.path(courseId)}/${timetableId}/blacklists`, body)
            .pipe(map(mapTimetableAtomJSON))

    updateBlacklist = (
        courseId: string,
        timetableId: string,
        blacklistId: string,
        body: BlacklistProtocol
    ): Observable<TimetableAtom> =>
        this.http
            .putById<BlacklistProtocol, TimetableAtomJSON>(
                `${this.path(courseId)}/${timetableId}/blacklists`,
                blacklistId,
                body
            )
            .pipe(map(mapTimetableAtomJSON))

    removeBlacklist = (courseId: string, timetableId: string, blacklistId: string): Observable<TimetableAtom> =>
        this.http
            .deleteById<TimetableAtomJSON>(this.path(courseId), `${timetableId}/blacklists/${blacklistId}`)
            .pipe(map(mapTimetableAtomJSON))
}
