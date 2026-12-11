import {Injectable, signal} from '@angular/core'
import {Observable} from 'rxjs'
import {tap} from 'rxjs/operators'

@Injectable({
    providedIn: 'root'
})
export class LoadingService {

    private readonly isLoading = signal(false)

    startSpinning = () => this.isLoading.set(true)

    stopSpinning = () => this.isLoading.set(false)

    isSpinning = (): boolean => this.isLoading()
}

export const withSpinning = <A>(service: LoadingService): ($: Observable<A>) => Observable<A> => {
    return $ => {
        service.startSpinning()
        return $.pipe(tap(() => service.stopSpinning(), () => service.stopSpinning()))
    }
}
