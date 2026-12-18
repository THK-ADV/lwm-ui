import {Time, TimeRange} from '../models/time.model'
import {nextAppointments, SemesterAppointment} from './appointments'

const at = (date: Date, start: string, end: string) =>
    ({date, start: Time.fromTimeString(start), end: Time.fromTimeString(end)}) as TimeRange as SemesterAppointment

it('keeps an appointment until it ends and then shows those of the next day', () => {
    const monday = new Date(2026, 9, 26)
    const thursday = new Date(2026, 9, 29)
    const early = at(monday, '08:00', '09:30')
    const late = at(monday, '12:00', '13:30')
    const next = [at(thursday, '08:00', '09:30'), at(thursday, '10:00', '11:30')]
    const all = [early, late, ...next]
    expect(nextAppointments(all, new Date(2026, 9, 26, 9, 29))).toEqual([early, late])
    expect(nextAppointments(all, new Date(2026, 9, 26, 9, 30))).toEqual([late])
    expect(nextAppointments(all, new Date(2026, 9, 26, 14))).toEqual(next)
    expect(nextAppointments(all, new Date(2026, 9, 30))).toEqual([])
})
