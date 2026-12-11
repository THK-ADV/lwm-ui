import {Component, OnInit, computed, inject, input, linkedSignal, output} from '@angular/core'
import {LabworkAtom} from '../../models/labwork.model'
import {Subscription} from 'rxjs'
import {LabworkService} from '../../services/labwork.service'
import {subscribe} from '../../utils/functions'
import {updateLabwork$} from '../../labworks/labwork-view-model'
import {MatButton} from '@angular/material/button'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-abstract-closing-view',
    templateUrl: './abstract-closing-view.component.html',
    styleUrls: ['./abstract-closing-view.component.scss'],
    imports: [AbstractHeaderComponent, MatButton]
})
export class AbstractClosingViewComponent implements OnInit {
    private readonly labworkService = inject(LabworkService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly titlePrefix = input.required<Readonly<string>>()
    readonly reportCardsAvailable = input.required<Readonly<boolean>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly labworkUpdate = output<LabworkAtom>()

    // the labwork including the updates made in this view
    private readonly currentLabwork = linkedSignal(() => this.labwork())

    readonly headerTitle = computed(() => `${this.titlePrefix()} für ${this.labwork().label}`)
    private subs: Subscription[]

    constructor() {
        this.subs = []
    }

    ngOnInit() {
        console.log('report-cards component loaded')
    }

    reportCardPublished = () =>
        this.currentLabwork().published

    publishReportCards = () => {
        this.subs.push(
            subscribe(
                updateLabwork$(
                    this.labworkService,
                    this.currentLabwork(),
                    u => ({...u, published: true})
                ),
                l => {
                    this.currentLabwork.set(l)
                    this.labworkUpdate.emit(l)
                }
            )
        )
    }
}
