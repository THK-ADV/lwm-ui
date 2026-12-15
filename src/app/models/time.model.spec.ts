import {calendarRange, compareByEnd, Time} from './time.model'
import {formatTime} from '../utils/lwmdate-adapter'

it.each([
    ['13:37:05', '13:37:05'], ['13:37', '13:37:00'], ['13', '13:00:00'], ['', '00:00:00'], ['bad', '00:00:00'],
    ['24:00', '00:00:00'], ['09:61:01.5', '10:01:01']
])('parses "%s" with zero defaults', (input, expected) => {
    const time = Time.fromTimeString(input)
    expect(formatTime(time)).toBe(expected)
    expect(formatTime(time, 'HH:mm')).toBe(expected.slice(0, 5))
})

it.each([[2, 29], [9, 25], [2, 8], [10, 1]])('combines local times on clock-change days without mutating the day (%i/%i)', (month, day) => {
    const date = new Date(2026, month, day)
    const range = {date, start: Time.fromTimeString('01:15'), end: Time.fromTimeString('04:30:01')}
    const result = calendarRange(range)
    expect(result.start).toEqual(new Date(2026, month, day, 1, 15))
    expect(result.end).toEqual(new Date(2026, month, day, 4, 30, 1))
    expect(date).toEqual(new Date(2026, month, day))
    expect(Time.fromDate(result.end).equals(range.end)).toBe(true)
})

it('orders slots on the same day by their end time', () => {
    const range = {date: new Date(2026, 2, 30), start: Time.startOfDay, end: Time.endOfDay}
    expect(compareByEnd({...range, end: Time.fromTimeString('09:30')}, range)).toBeLessThan(0)
})
