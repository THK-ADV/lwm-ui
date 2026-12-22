import {Injectable, inject} from '@angular/core'
import {HttpClient, HttpErrorResponse, HttpParams} from '@angular/common/http'
import {Observable, throwError} from 'rxjs'
import {catchError, map} from 'rxjs/operators'
import {AlertService} from './alert.service'

export interface LWMError {
    status: number
    message: string
}

export interface PartialResult<A> {
    created: A[]
    failed: string[]
}

export const nonAtomicParams = new HttpParams().set('atomic', 'false')

export const atomicParams = new HttpParams().set('atomic', 'true')

@Injectable({providedIn: 'root'})
export class HttpService {
    private readonly http = inject(HttpClient)
    private readonly alertService = inject(AlertService)

    private handleError = (response: HttpErrorResponse): Observable<never> => {
        const error: LWMError = {status: response.status, message: response.error?.message ?? 'unknown message'}
        console.error('HTTP request failed', response)
        this.alertService.reportLWMError(error)
        return throwError(() => error)
    }

    get<T>(url: string, params?: HttpParams): Observable<T> {
        return this.http.get<T>(url, {params}).pipe(catchError(this.handleError))
    }

    getAll<T>(url: string, params?: HttpParams): Observable<T[]> {
        return this.get<T[]>(url, params)
    }

    getById<T>(url: string, id: string, params?: HttpParams): Observable<T> {
        return this.get<T>(`${url}/${id}`, params)
    }

    create<I, O>(url: string, body: I, params?: HttpParams): Observable<O> {
        return this.http.post<O>(url, body, {params}).pipe(catchError(this.handleError))
    }

    put<I, O>(url: string, body: I, params?: HttpParams): Observable<O> {
        return this.http.put<O>(url, body, {params}).pipe(catchError(this.handleError))
    }

    putById<I, O>(url: string, id: string, body: I, params?: HttpParams): Observable<O> {
        return this.put<I, O>(`${url}/${id}`, body, params)
    }

    deleteById<T>(url: string, id: string): Observable<T> {
        return this.delete<T>(`${url}/${id}`)
    }

    delete<T>(url: string): Observable<T> {
        return this.http.delete<T>(url).pipe(catchError(this.handleError))
    }

    download(url: string): Observable<Blob> {
        return this.http.get(url, {responseType: 'blob'}).pipe(catchError(this.handleError))
    }

    downloadXlsSheet(url: string): Observable<Blob> {
        return this.download(url).pipe(map(data => new Blob([data], {type: 'application/vnd.ms-excel'})))
    }
}
