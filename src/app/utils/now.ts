import {toSignal} from '@angular/core/rxjs-interop'
import {interval, map} from 'rxjs'

/** The current time, kept up to date for pages that stay open. */
export const injectNow = () => toSignal(interval(60_000).pipe(map(() => new Date())), {initialValue: new Date()})
