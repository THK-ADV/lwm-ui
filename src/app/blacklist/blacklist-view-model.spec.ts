import {Time} from '../models/time.model'
import {blacklistForm} from './blacklist-view-model'

describe('Local blacklist form', () => {
    const existing = {
        id: 'b',
        label: 'Klausur',
        global: false,
        date: new Date(2026, 3, 1),
        start: Time.fromTimeString('09:00'),
        end: Time.fromTimeString('12:30')
    }

    it('keeps the times that were not changed', () => {
        const times = (form: ReturnType<typeof blacklistForm>) => {
            const {start, end} = form.makeProtocol()
            return [start, end]
        }
        expect(times(blacklistForm(false, existing))).toEqual(['09:00:00', '12:30:00'])
        expect(times(blacklistForm(false))).toEqual(['00:00:00', '23:59:59'])
        expect(times(blacklistForm(true, existing))).toEqual(['00:00:00', '23:59:59'])
    })

    it.each([
        ['08:59', false],
        ['09:00', false],
        ['09:01', true],
        // The browser reports an incomplete or impossible time as an empty value.
        ['', false]
    ])('accepts an end of "%s" after a start at 09:00: %s', (end, valid) => {
        const {formGroup} = blacklistForm(false, existing)
        formGroup.controls['end'].setValue(end)
        expect(formGroup.valid).toBe(valid)
    })
})
