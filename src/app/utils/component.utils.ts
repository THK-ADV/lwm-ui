import {ActivatedRoute} from '@angular/router'
import {LabworkService} from '../services/labwork.service'
import {Observable} from 'rxjs'
import {LabworkAtom} from '../models/labwork.model'
import {map, switchMap} from 'rxjs/operators'
import {User} from '../models/user.model'

export const fetchLabwork$ = (route: ActivatedRoute, labworkService: LabworkService): Observable<LabworkAtom> => {
    return route.paramMap.pipe(
        map(paramMap => ({lid: paramMap.get('lid') || '', cid: paramMap.get('cid') || ''})),
        switchMap(({lid, cid}) => labworkService.get(cid, lid))
    )
}

export const makePath = (resource: string, courseId: string, labworkId?: string): string =>
    `courses/${courseId}${labworkId ? `/labworks/${labworkId}` : ''}/${resource}`

export const formatUser = (user: User): string =>
    `${fullUserName(user)} (${user.systemId})`

export const fullUserName = (user: User): string =>
    `${user.lastname}, ${user.firstname}`

export const getInitials = (user?: User): string => {
    if (user) {
        return user.firstname.substring(0, 1).toUpperCase() + user.lastname.substring(0, 1).toUpperCase()
    } else {
        return 'n.a'
    }
}
