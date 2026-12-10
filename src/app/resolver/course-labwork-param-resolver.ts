import {ActivatedRoute, ResolveFn} from '@angular/router'
import {EMPTY, of} from 'rxjs'

export interface Params {
    course: string,
    labwork: string
}

export const params = (route: ActivatedRoute): Params =>
    route.snapshot.data.params

export const courseLabworkParamResolver: ResolveFn<Params> = route => {
    const course = route.paramMap.get('cid')
    const labwork = route.paramMap.get('lid')

    if (!(course && labwork)) {
        return EMPTY
    }

    return of({course: course, labwork: labwork})
}
