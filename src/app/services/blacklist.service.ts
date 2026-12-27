import {HttpParams} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {Observable} from 'rxjs'
import {Blacklist, BlacklistJSON, BlacklistProtocol} from '../models/blacklist.model'
import {HttpService, PartialResult} from './http.service'
import {map} from 'rxjs/operators'
import {mapTimeRange} from '../utils/http-utils'

interface BlacklistFilter {
    global: boolean
    since?: string
    until?: string
}

export interface BlacklistRangeProtocol {
    label: string
    start: string
    end: string
}

@Injectable({
    providedIn: 'root'
})
export class BlacklistService {
    private http = inject(HttpService)

    private path = 'blacklists'

    private downloadPath = (year: number) => `${this.path}/year/${year}`

    getAllWithFilter = (filter: BlacklistFilter): Observable<Blacklist[]> =>
        this.http
            .getAll<BlacklistJSON>(this.path, new HttpParams({fromObject: {...filter}}))
            .pipe(map(rows => rows.map(mapTimeRange)))

    download = (year: number): Observable<PartialResult<Blacklist>> =>
        this.http
            .create<Object, PartialResult<BlacklistJSON>>(this.downloadPath(year), {})
            .pipe(map(pr => ({...pr, created: pr.created.map(mapTimeRange)})))

    preview = (year: number): Observable<Blacklist[]> =>
        this.http.getAll<BlacklistJSON>(this.downloadPath(year)).pipe(map(rows => rows.map(mapTimeRange)))

    delete = (id: string): Observable<Blacklist> =>
        this.http.deleteById<BlacklistJSON>(this.path, id).pipe(map(mapTimeRange))

    create = (protocol: BlacklistProtocol): Observable<Blacklist> =>
        this.http.create<BlacklistProtocol, BlacklistJSON>(this.path, protocol).pipe(map(mapTimeRange))

    createFromRange = (range: BlacklistRangeProtocol): Observable<Blacklist[]> =>
        this.http
            .create<BlacklistRangeProtocol, BlacklistJSON[]>(`${this.path}/range`, range)
            .pipe(map(rows => rows.map(mapTimeRange)))

    update = (protocol: BlacklistProtocol, id: string): Observable<Blacklist> =>
        this.http.putById<BlacklistProtocol, BlacklistJSON>(this.path, id, protocol).pipe(map(mapTimeRange))
}
