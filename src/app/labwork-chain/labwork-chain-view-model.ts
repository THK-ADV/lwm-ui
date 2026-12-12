import {TimetableService} from '../services/timetable.service'
import {LabworkAtom} from '../models/labwork.model'
import {TimetableAtom, TimetableProtocol} from '../models/timetable'
import {Observable, of} from 'rxjs'
import {AssignmentEntry} from '../models/assignment-plan.model'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {map, switchMap} from 'rxjs/operators'
import {format} from '../utils/lwmdate-adapter'
import {BlacklistService} from '../services/blacklist.service'
import {Blacklist} from '../models/blacklist.model'
import {Semester} from '../models/semester.model'

export const fetchOrCreateTimetable = (
    timetableService: TimetableService,
    blacklistService: BlacklistService,
    labwork: LabworkAtom
): Observable<TimetableAtom> => {
    return fetchTimetable(timetableService, labwork).pipe(
        switchMap(tt => tt ? of(tt) : createTimetableSkeleton(timetableService, blacklistService, labwork))
    )
}

export const fetchAssignmentEntries = (
    service: AssignmentEntriesService,
    labwork: LabworkAtom
): Observable<AssignmentEntry[]> => {
    return service.getAllWithFilter(labwork.course.id, {attribute: 'labwork', value: labwork.id})
}

const fetchTimetable = (
    service: TimetableService,
    labwork: LabworkAtom
): Observable<TimetableAtom | undefined> => {
    return service.getAllWithFilter(labwork.course.id, {attribute: 'labwork', value: labwork.id}).pipe(
        map(xs => xs[0])
    )
}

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

const globalBlacklistsWithinSemester = (
    service: BlacklistService,
    semester: Semester
): Observable<Blacklist[]> => {
    return service.getAllWithFilter(
        {attribute: 'global', value: 'true'},
        {attribute: 'since', value: format(semester.start, 'yyyy-MM-dd')},
        {attribute: 'until', value: format(semester.end, 'yyyy-MM-dd')},
    )
}
