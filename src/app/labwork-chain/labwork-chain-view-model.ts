import {TimetableService} from '../services/timetable.service'
import {LabworkAtom} from '../models/labwork.model'
import {TimetableAtom, TimetableProtocol} from '../models/timetable'
import {Observable, of} from 'rxjs'
import {switchMap} from 'rxjs/operators'
import {format} from '../utils/lwmdate-adapter'
import {BlacklistService} from '../services/blacklist.service'
import {Blacklist} from '../models/blacklist.model'
import {Semester} from '../models/semester.model'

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
                    : labwork$.pipe(
                          switchMap(labwork => createTimetableSkeleton(timetableService, blacklistService, labwork))
                      )
            )
        )

const createTimetableSkeleton = (
    timetableService: TimetableService,
    blacklistService: BlacklistService,
    labwork: LabworkAtom
): Observable<TimetableAtom> => {
    const protocol = (bls: Blacklist[]): TimetableProtocol => ({
        labwork: labwork.id,
        start: format(labwork.semester.start, 'yyyy-MM-dd'),
        entries: [],
        localBlacklist: bls.map(b => b.id)
    })

    return globalBlacklistsWithinSemester(blacklistService, labwork.semester).pipe(
        switchMap(bls => timetableService.create(labwork.course.id, protocol(bls)))
    )
}

const globalBlacklistsWithinSemester = (service: BlacklistService, semester: Semester): Observable<Blacklist[]> => {
    return service.getAllWithFilter(
        {attribute: 'global', value: 'true'},
        {attribute: 'since', value: format(semester.start, 'yyyy-MM-dd')},
        {attribute: 'until', value: format(semester.end, 'yyyy-MM-dd')}
    )
}
