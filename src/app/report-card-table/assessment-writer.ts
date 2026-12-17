import {inject} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {catchError, concatMap, of, Subject, tap} from 'rxjs'
import {GradableEntry, ReportCardEntryType} from '../models/report-card-entry.model'
import {ReportCardEntryTypeService} from '../services/report-card-entry-type.service'

interface AssessmentChange {
    entry: GradableEntry
    type: ReportCardEntryType
    syncControl: () => void
}

export function createAssessmentWriter(currentEntry: () => GradableEntry) {
    const service = inject(ReportCardEntryTypeService)
    const changes = new Subject<AssessmentChange>()
    let latest: AssessmentChange

    changes
        .pipe(
            concatMap(change => {
                const {entry, type} = change
                return service.update(entry.labwork.course, type.id, type).pipe(
                    catchError(() => of(null)),
                    tap(saved => {
                        if (saved) entry.entryTypes = entry.entryTypes.map(t => (t.id === saved.id ? saved : t))
                        // The same value may have been selected again while this request was pending.
                        if (change === latest && currentEntry() === entry) change.syncControl()
                    })
                )
            }),
            takeUntilDestroyed()
        )
        .subscribe()

    return (type: ReportCardEntryType, syncControl: () => void) => {
        latest = {entry: currentEntry(), type, syncControl}
        changes.next(latest)
    }
}
