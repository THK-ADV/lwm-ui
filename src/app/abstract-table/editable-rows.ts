import {effect, inject, signal} from '@angular/core'
import {Observable} from 'rxjs'
import {UniqueEntity} from '../models/unique.entity.model'
import {AlertService} from '../services/alert.service'

// Most rows have a label. Others, such as applications, are recognised in the table itself.
const named = (item: object, done: string) => ('label' in item ? `„${item.label}“ ${done}.` : `Eintrag ${done}.`)

export function editableRows<T extends UniqueEntity>(source: () => Observable<T[]>) {
    const alerts = inject(AlertService)
    /** Undefined while loading, null if it could not be loaded */
    const rows = signal<T[] | null | undefined>(undefined)
    effect(cleanup => {
        rows.set(undefined)
        // HttpService reports the error.
        const subscription = source().subscribe({next: data => rows.set(data), error: () => rows.set(null)})
        cleanup(() => subscription.unsubscribe())
    })
    return {
        values: rows.asReadonly(),
        add: (item: T) => {
            rows.update(all => all && [...all, item])
            alerts.reportSuccess(named(item, 'hinzugefügt'))
        },
        addMany: (items: T[]) => {
            rows.update(all => all && [...all, ...items])
            alerts.reportSuccess(
                items.length === 1 ? named(items[0], 'hinzugefügt') : `${items.length} Einträge hinzugefügt.`
            )
        },
        update: (item: T) => {
            rows.update(all => all?.map(row => (row.id === item.id ? item : row)))
            alerts.reportSuccess(named(item, 'gespeichert'))
        },
        remove: (item: UniqueEntity) => {
            const removed = rows()?.find(row => row.id === item.id)
            if (!removed) return
            rows.update(all => all?.filter(row => row.id !== item.id))
            alerts.reportSuccess(named(removed, 'gelöscht'))
        }
    }
}
