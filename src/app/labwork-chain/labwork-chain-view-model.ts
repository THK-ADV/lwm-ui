import {TimetableService} from '../services/timetable.service'
import {LabworkAtom} from '../models/labwork.model'
import {TimetableAtom} from '../models/timetable'
import {Observable, of} from 'rxjs'
import {switchMap} from 'rxjs/operators'
import {format} from '../utils/lwmdate-adapter'
import {BlacklistService} from '../services/blacklist.service'

/** The labwork is only needed to create a missing timetable. */
export const fetchOrCreateTimetable = (
    timetableService: TimetableService,
    blacklistService: BlacklistService,
    courseId: string,
    labworkId: string,
    labwork$: Observable<LabworkAtom>
): Observable<TimetableAtom> =>
    timetableService
        .get(courseId, labworkId)
        .pipe(
            switchMap(timetable =>
                timetable
                    ? of(timetable)
                    : labwork$.pipe(switchMap(labwork => createTimetable(timetableService, blacklistService, labwork)))
            )
        )

const createTimetable = (
    timetableService: TimetableService,
    blacklistService: BlacklistService,
    {id, course, semester}: LabworkAtom
): Observable<TimetableAtom> => {
    const start = format(semester.start, 'yyyy-MM-dd')
    return blacklistService
        .getAllWithFilter({global: true, since: start, until: format(semester.end, 'yyyy-MM-dd')})
        .pipe(
            switchMap(blacklists =>
                timetableService.create(course.id, {
                    labwork: id,
                    start,
                    entries: [],
                    localBlacklist: blacklists.map(b => b.id)
                })
            )
        )
}
