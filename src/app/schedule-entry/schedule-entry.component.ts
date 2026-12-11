import {Component, DestroyRef, OnInit, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {ActivatedRoute} from '@angular/router'
import {EMPTY, zip} from 'rxjs'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {switchMap} from 'rxjs/operators'
import {ScheduleEntryService} from '../services/schedule-entry.service'
import {ScheduleEntryAtom} from '../models/schedule-entry.model'
import {ReportCardEntryAtom} from '../models/report-card-entry.model'
import {subscribe} from '../utils/functions'
import {ReportCardRescheduledAtom} from '../models/report-card-rescheduled.model'
import {ScheduleEntryTableComponent} from './schedule-entry-table/schedule-entry-table.component'
import {ScheduleEntryHeaderComponent} from './schedule-entry-header/schedule-entry-header.component'

export const isRescheduledInto = (s: ScheduleEntryAtom, rescheduled?: ReportCardRescheduledAtom): boolean =>
    rescheduled !== undefined &&
    rescheduled.date.getTime() === s.date.getTime() &&
    rescheduled.start.equals(s.start) &&
    rescheduled.end.equals(s.end) &&
    rescheduled.room.id === s.room.id

@Component({
    selector: 'lwm-schedule-entry',
    templateUrl: './schedule-entry.component.html',
    styleUrls: ['./schedule-entry.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ScheduleEntryHeaderComponent, ScheduleEntryTableComponent]
})
export class ScheduleEntryComponent implements OnInit {
    private readonly route = inject(ActivatedRoute)
    private readonly scheduleEntryService = inject(ScheduleEntryService)
    private readonly reportCardService = inject(ReportCardEntryService)
    private readonly destroyRef = inject(DestroyRef)

    readonly reportCardEntries = signal<Readonly<[ReportCardEntryAtom, number, ReportCardRescheduledAtom[]][]> | undefined>(undefined)
    readonly scheduleEntry = signal<Readonly<ScheduleEntryAtom> | undefined>(undefined)

    ngOnInit(): void {
        subscribe(
            this.route.paramMap.pipe(
                switchMap(map => {
                    const cid = map.get('cid')
                    const sid = map.get('sid')
                    return cid && sid
                        ? zip(this.reportCardService.fromScheduleEntry(cid, sid), this.scheduleEntryService.get(cid, sid))
                        : EMPTY
                }),
                takeUntilDestroyed(this.destroyRef)
            ),
            data => this.updateUI(data[0], data[1])
        )
    }


    private updateUI = (reportCardEntries: Readonly<[ReportCardEntryAtom, number, ReportCardRescheduledAtom[]][]>, scheduleEntry: Readonly<ScheduleEntryAtom>) => {
        this.reportCardEntries.set(reportCardEntries)
        this.scheduleEntry.set(scheduleEntry)
    }
}
