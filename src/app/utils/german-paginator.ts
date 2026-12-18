import {FactoryProvider} from '@angular/core'
import {MatPaginatorIntl} from '@angular/material/paginator'

export const germanPaginator: FactoryProvider = {
    provide: MatPaginatorIntl,
    useFactory: () => {
        const intl = new MatPaginatorIntl()
        intl.itemsPerPageLabel = 'Einträge pro Seite:'
        intl.nextPageLabel = 'Nächste Seite'
        intl.previousPageLabel = 'Vorherige Seite'
        intl.firstPageLabel = 'Erste Seite'
        intl.lastPageLabel = 'Letzte Seite'
        intl.getRangeLabel = (page, pageSize, length) => {
            const start = Math.min(page * pageSize + 1, length)
            return `${start} – ${Math.min((page + 1) * pageSize, length)} von ${length}`
        }
        return intl
    }
}
