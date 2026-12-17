import {inject} from '@angular/core'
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

    // Not bound to the component, so waiting changes are still saved if the user leaves.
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
            })
        )
        .subscribe()

    return (type: ReportCardEntryType, syncControl: () => void) => {
        latest = {entry: currentEntry(), type, syncControl}
        changes.next(latest)
    }
}
