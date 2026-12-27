import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {ScheduleEntryService} from '../../../services/schedule-entry.service'
import {ScheduleComponent} from './schedule.component'

it.each([true, false])('deletes report cards only after naming them (existing: %s)', hasReportCards => {
    const open = vi.fn((..._: unknown[]) => ({afterClosed: () => of('l')}))
    const remove = vi.fn(() => of({}))
    TestBed.configureTestingModule({
        providers: [
            {provide: MatDialog, useValue: {open}},
            {provide: ScheduleEntryService, useValue: {delete: remove}}
        ]
    }).overrideComponent(ScheduleComponent, {set: {template: '', imports: []}})
    const fixture = TestBed.createComponent(ScheduleComponent)
    fixture.componentRef.setInput('labwork', {id: 'l', course: {id: 'c'}})
    fixture.componentRef.setInput('hasReportCards', hasReportCards)
    fixture.componentInstance.onDelete()
    const {label} = (open.mock.calls[0][1] as {data: {label: string}}).data
    expect(label.includes('Bewertungen')).toBe(hasReportCards)
    expect(remove).toHaveBeenCalledExactlyOnceWith('c', 'l', hasReportCards)
})
