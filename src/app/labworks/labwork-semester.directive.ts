import {computed, contentChild, Directive, effect, input} from '@angular/core'
import {MatSort} from '@angular/material/sort'
import {MatTableDataSource} from '@angular/material/table'
import {LabworkWithApplications} from '../services/labwork.service'

@Directive({
    selector: 'mat-expansion-panel[labworks]',
    exportAs: 'labworkSemester'
})
export class LabworkSemesterDirective {
    private readonly sort = contentChild(MatSort)

    readonly labworks = input.required<LabworkWithApplications[]>()
    readonly columns = ['label', 'applications', 'subscribable', 'published', 'action']
    readonly table = new MatTableDataSource<LabworkWithApplications>()

    readonly total = computed(() =>
        this.labworks().reduce<number | undefined>(
            (sum, {applications}) => (sum === undefined || applications === null ? undefined : sum + applications),
            0
        )
    )

    readonly trackLabwork = (_: number, labwork: LabworkWithApplications) => labwork.id

    constructor() {
        effect(() => (this.table.sort = this.sort() ?? null))
        effect(() => (this.table.data = this.labworks()))
    }
}
