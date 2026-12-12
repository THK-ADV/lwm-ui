import {computed, Injectable, signal} from '@angular/core'
import {defer, finalize, MonoTypeOperatorFunction} from 'rxjs'

@Injectable({providedIn: 'root'})
export class LoadingService {
    private readonly pending = signal(0)
    readonly isSpinning = computed(() => this.pending() > 0)

    withSpinning<T>(): MonoTypeOperatorFunction<T> {
        return source => defer(() => {
            this.pending.update(count => count + 1)
            return source.pipe(finalize(() => this.pending.update(count => count - 1)))
        })
    }
}
