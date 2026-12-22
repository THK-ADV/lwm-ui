import {Component, input, model} from '@angular/core'
import {MatCheckbox} from '@angular/material/checkbox'
import {EvaluationPreview} from '../../models/report-card-evaluation'

/** A labwork to choose next to what the rules mean for it. */
export interface LabworkOption {
    id: string
    label: string
    /** Keeps the choice as it is. */
    fixed: boolean
    preview?: Pick<EvaluationPreview, 'passed' | 'students'>
    /** Why the rules do not fit. */
    problem?: string
    hints?: string[]
}

let groups = 0

/** Shows which labworks of a semester are meant and allows to leave others than the current one out. */
@Component({
    selector: 'lwm-labwork-selection',
    templateUrl: './labwork-selection.component.html',
    styleUrls: ['./labwork-selection.component.scss'],
    imports: [MatCheckbox],
    host: {
        role: 'group',
        '[attr.aria-labelledby]': 'id'
    }
})
export class LabworkSelectionComponent {
    readonly heading = input.required<string>()
    readonly labworks = input.required<LabworkOption[]>()
    /** The labwork whose page is open. It is always selected. */
    readonly current = input.required<string>()
    readonly selected = model.required<ReadonlySet<string>>()
    /** Whether new numbers are on their way. */
    readonly outdated = input(false)

    // The rules stay on the page while the dialog for an evaluation is open.
    readonly id = `labworks-${groups++}`

    select(id: string, selected: boolean) {
        const ids = new Set(this.selected())
        if (selected) ids.add(id)
        else ids.delete(id)
        this.selected.set(ids)
    }
}
