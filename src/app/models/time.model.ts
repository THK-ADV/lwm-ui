export interface TimeRange {
    date: Date
    start: Time
    end: Time
}

export interface TimeRangeJSON {
    date: string
    start: string
    end: string
}

export class Time {
    private constructor(
        readonly hour: number,
        readonly minute: number,
        readonly seconds: number
    ) {}

    static fromTimeString(value: string): Time {
        const [hour = 0, minute = 0, seconds = 0] = value.split(':').map(Number).filter(Number.isFinite)
        // Preserve the clock rollover previously provided by Date.setHours, independent of DST.
        const total = Math.trunc(hour) * 3600 + Math.trunc(minute) * 60 + Math.trunc(seconds)
        const day = 24 * 3600
        const elapsed = ((total % day) + day) % day
        return new Time(Math.floor(elapsed / 3600), Math.floor(elapsed / 60) % 60, elapsed % 60)
    }

    static fromDate(date: Date): Time {
        return new Time(date.getHours(), date.getMinutes(), date.getSeconds())
    }

    static readonly startOfDay = new Time(0, 0, 0)
    static readonly endOfDay = new Time(23, 59, 59)

    at(day: Date): Date {
        return new Date(day.getFullYear(), day.getMonth(), day.getDate(), this.hour, this.minute, this.seconds)
    }

    equals(that: Time): boolean {
        return this.hour === that.hour && this.minute === that.minute && this.seconds === that.seconds
    }
}

export function isFullDay({start, end}: TimeRange) {
    return start.equals(Time.startOfDay) && end.equals(Time.endOfDay)
}

export function calendarRange({date, start, end}: TimeRange) {
    return {start: start.at(date), end: end.at(date)}
}

export function compareByEnd(a: TimeRange, b: TimeRange): number {
    return a.date.getTime() - b.date.getTime() ||
        a.end.hour - b.end.hour || a.end.minute - b.end.minute || a.end.seconds - b.end.seconds
}
