import {EMPTY, NEVER, throwError} from 'rxjs'
import {LoadingService} from './loading.service'

it('stops only after all pending operations complete, fail or are cancelled', () => {
    const loading = new LoadingService()
    const pending = NEVER.pipe(loading.withSpinning())
    expect(loading.isSpinning()).toBe(false)
    const subscription = pending.subscribe()
    EMPTY.pipe(loading.withSpinning()).subscribe()
    expect(loading.isSpinning()).toBe(true)
    subscription.unsubscribe()
    expect(loading.isSpinning()).toBe(false)
    throwError(() => new Error()).pipe(loading.withSpinning()).subscribe({error: () => {}})
    expect(loading.isSpinning()).toBe(false)
})
