import {Injectable, inject} from '@angular/core'
import {HttpClient, HttpErrorResponse, HttpParams} from '@angular/common/http'
import {Observable, throwError} from 'rxjs'
import {catchError, map, tap} from 'rxjs/operators'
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

export const makeErrorMessage = (
    errorResponse: HttpErrorResponse,
    logMsg: boolean,
    alertService?: AlertService
): LWMError => {
    if (logMsg) {
        if (errorResponse.error instanceof ErrorEvent) {
            // A client-side or network alert occurred. Handle it accordingly.
            console.error('An alert occurred:', errorResponse.error.message)
        } else {
            // The backend returned an unsuccessful response code.
            // The response body may contain clues as to what went wrong,
            console.error('Backend returned', errorResponse)
        }
    }

    const status = errorResponse.status
    const msg = errorResponse.error?.message ?? 'unknown message'
    const lwmError = {status: status, message: msg}

    alertService?.reportLWMError(lwmError)

    return lwmError
}

@Injectable({
    providedIn: 'root'
})
export class HttpService {
    private http = inject(HttpClient)
    private alertService = inject(AlertService)

    private handleError = (error: HttpErrorResponse): Observable<never> =>
        throwError(makeErrorMessage(error, true, this.alertService))

    // tslint:disable-next-line:no-console
    private logResp = <T>(action: string, url: string) => (t: T) => console.debug('HTTP SERVICE', action, url, t)

    getAll = <T>(
        url: string,
        params?: HttpParams
    ): Observable<T[]> => this.http
        .get<T[]>(url, {params})
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('getAll', url))
        ) as Observable<T[]>

    get = <T>(
        url: string,
        id: string,
        params?: HttpParams
    ): Observable<T> => this.http
        .get<T>(`${url}/${id}`, {params})
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('get', url))
        ) as Observable<T>

    get_ = <T>(
        url: string,
        params?: HttpParams
    ): Observable<T> => this.http
        .get<T>(url, {params})
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('get_', url))
        ) as Observable<T>

    downloadXlsSheet = (
        url: string
    ): Observable<Blob> => {
        const options = {
            responseType: 'blob' as 'json'
        }

        return this.http
            .get<Blob>(url, options)
            .pipe(
                catchError(this.handleError),
                tap(this.logResp('download', url)),
                map((data) => new Blob([data as BlobPart], {type: 'application/vnd.ms-excel'}))
            )
    }

    delete = <T>(
        url: string,
        id: string
    ): Observable<T> => this.http
        .delete<T>(`${url}/${id}`)
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('delete', url))
        ) as Observable<T>

    delete_ = (
        url: string,
    ): Observable<unknown> => this.http
        .delete(url)
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('delete', url))
        ) as Observable<unknown>

    create = <I, O>(
        url: string,
        element: I,
        params?: HttpParams
    ): Observable<O> => this.http
        .post<O>(url, element, {params})
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('create', url))
        ) as Observable<O>

    put = <I, O>(
        url: string,
        id: string,
        element: I,
        params?: HttpParams
    ): Observable<O> => this.http
        .put<O>(`${url}/${id}`, element, {params})
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('put', url))
        ) as Observable<O>

    put_ = <I, O>(
        url: string,
        body: I
    ): Observable<O> => this.http
        .put<O>(url, body)
        .pipe(
            catchError(this.handleError),
            tap(this.logResp('put_', url))
        ) as Observable<O>
}
