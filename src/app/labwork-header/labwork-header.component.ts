import {Component, input} from '@angular/core'
import {MatIcon} from '@angular/material/icon'
import {RouterLink, RouterLinkActive} from '@angular/router'
import {LabworkAtom} from '../models/labwork.model'

/** The views of a labwork in the order they are needed during a semester. */
export const labworkViews = [
    {path: 'chain', label: 'Planung'},
    {path: 'applications', label: 'Anmeldungen'},
    {path: 'groups', label: 'Gruppen'},
    {path: 'reportCardEntryType', label: 'Abnahmen'},
    {path: 'graduates', label: 'Absolventen'}
]

@Component({
    selector: 'lwm-labwork-header',
    templateUrl: './labwork-header.component.html',
    styleUrls: ['./labwork-header.component.scss'],
    imports: [MatIcon, RouterLink, RouterLinkActive]
})
export class LabworkHeaderComponent {
    protected readonly views = labworkViews
    readonly labwork = input.required<Readonly<LabworkAtom>>()
}
