import {BreakpointObserver} from '@angular/cdk/layout'
import {inject, Signal} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {map} from 'rxjs'

const injectMediaQuery = (query: string): Signal<boolean> =>
    toSignal(
        inject(BreakpointObserver)
            .observe(query)
            .pipe(map(({matches}) => matches)),
        {requireSync: true}
    )

// Keep in sync with the mixins in lwm.vars.scss.
export const injectPhone = () => injectMediaQuery('(max-width: 599.98px)')

/** The sidebar would squeeze the content, so it has to lie on top of it. */
export const injectNarrow = () => injectMediaQuery('(max-width: 1199.98px)')
