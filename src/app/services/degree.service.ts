import {Injectable, inject} from '@angular/core'
import {HttpService} from './http.service'
import {Observable} from 'rxjs'
import {Degree, DegreeProtocol} from '../models/degree.model'

@Injectable({
    providedIn: 'root'
})
export class DegreeService {
    private http = inject(HttpService)

    private path = 'degrees'

    getAll = (): Observable<Degree[]> => this.http.getAll(this.path)

    update = (degree: DegreeProtocol, id: string): Observable<Degree> => this.http.putById(this.path, id, degree)
}
