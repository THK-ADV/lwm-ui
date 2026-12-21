import {Blacklist, BlacklistProtocol} from '../../models/blacklist.model'
import {format, formatTime} from '../../utils/lwmdate-adapter'
import {isFullDay} from '../../models/time.model'
import {Observable} from 'rxjs'
import {TimetableService} from '../../services/timetable.service'
import {TimetableAtom} from '../../models/timetable'

export const fullBlacklistLabel = (blacklist: Blacklist): string => {
    let str = `${blacklist.label} am ${format(blacklist.date, 'dd.MM.yyyy')}`

    if (!isFullDay(blacklist)) {
        str += ` von ${formatTime(blacklist.start)} - ${formatTime(blacklist.end)}`
    }

    return str
}

export const removeBlacklistFromTimetable$ =
    (service: TimetableService, timetable: Readonly<TimetableAtom>): ((id: string) => Observable<TimetableAtom>) =>
    blacklistId =>
        service.removeBlacklist(timetable.labwork.course, timetable.id, blacklistId)

export const addBlacklistToTimetable$ =
    (
        service: TimetableService,
        timetable: Readonly<TimetableAtom>
    ): ((b: BlacklistProtocol) => Observable<TimetableAtom>) =>
    b =>
        service.addBlacklist(timetable.labwork.course, timetable.id, b)

export const updateBlacklistInTimetable$ =
    (
        service: TimetableService,
        timetable: Readonly<TimetableAtom>,
        id: string
    ): ((b: BlacklistProtocol) => Observable<TimetableAtom>) =>
    b =>
        service.updateBlacklist(timetable.labwork.course, timetable.id, id, b)
