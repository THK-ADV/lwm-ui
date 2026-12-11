import {computed, contentChild, Directive, effect, inject, input, signal} from '@angular/core'
import {rxResource} from '@angular/core/rxjs-interop'
import {MatSort} from '@angular/material/sort'
import {MatTableDataSource} from '@angular/material/table'
import {catchError, forkJoin, of} from 'rxjs'
import {LabworkAtom} from '../models/labwork.model'
import {LabworkApplicationService} from '../services/labwork-application.service'

@Directive({
    selector: 'mat-expansion-panel[labworks]',
    exportAs: 'labworkSemester'
})
export class LabworkSemesterDirective {
    private readonly service = inject(LabworkApplicationService)
    private readonly sort = contentChild(MatSort)

    readonly labworks = input.required<LabworkAtom[]>()
    readonly columns = ['label', 'applications', 'subscribable', 'published', 'action']
    readonly table = new MatTableDataSource<LabworkAtom & {applications?: number | null}>()

    readonly opened = signal(false)

    // Editing a label should not reload counts for every semester.
    private readonly requested = computed(() => this.opened() ? this.labworks() : undefined, {
        equal: (a, b) => a === b || !!a && !!b && a.length === b.length && a.every((l, i) => l.id === b[i].id)
    })
    private readonly counts = rxResource({
        params: this.requested,
        stream: ({params}) => forkJoin(params.map(l => this.service.count(l.course.id, l.id).pipe(
            catchError(() => of(null))
        )))
    })

    readonly total = computed(() => {
        if (!this.counts.hasValue()) return undefined
        const counts = this.counts.value()
        return counts.every(n => n !== null) ? counts.reduce((sum, n) => sum + n, 0) : undefined
    })

    readonly trackLabwork = (_: number, labwork: LabworkAtom) => labwork.id

    constructor() {
        effect(() => this.table.sort = this.sort() ?? null)
        effect(() => {
            const counts = this.counts.hasValue() ? this.counts.value() : []
            this.table.data = this.labworks().map((l, i) => ({...l, applications: counts[i]}))
        })
    }
}
