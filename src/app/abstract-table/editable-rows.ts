import {effect, inject, signal} from '@angular/core'
import {Observable} from 'rxjs'
import {makeHtmlParagraphs} from '../html-builder/html-builder'
import {UniqueEntity} from '../models/unique.entity.model'
import {AlertService} from '../services/alert.service'

export function editableRows<T extends UniqueEntity>(source: () => Observable<T[]>) {
    const alerts = inject(AlertService)
    const rows = signal<T[]>([])
    effect(cleanup => {
        rows.set([])
        const subscription = source().subscribe(data => rows.set(data))
        cleanup(() => subscription.unsubscribe())
    })
    return {
        values: rows.asReadonly(),
        add: (item: T) => {
            rows.update(all => [...all, item])
            alerts.reportSuccess('created: ' + JSON.stringify(item))
        },
        addMany: (items: T[]) => {
            rows.update(all => [...all, ...items])
            alerts.reportAlert({type: 'success', body: makeHtmlParagraphs(items, x => JSON.stringify(x))})
        },
        update: (item: T) => {
            rows.update(all => all.map(row => (row.id === item.id ? item : row)))
            alerts.reportSuccess('updated: ' + JSON.stringify(item))
        },
        remove: (item: UniqueEntity) => {
            const removed = rows().find(row => row.id === item.id)
            if (!removed) return
            rows.update(all => all.filter(row => row.id !== item.id))
            alerts.reportSuccess('deleted: ' + JSON.stringify(removed))
        }
    }
}
