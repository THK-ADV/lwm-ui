import {Component, inject, input, output} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'
import {Subscription} from 'rxjs'
import {subscribe} from '../../../utils/functions'
import {LoadingService, withSpinning} from '../../../services/loading.service'
import {MatButton} from '@angular/material/button'
import {AbstractClosingViewComponent} from '../../abstract-closing-view/abstract-closing-view.component'

@Component({
    selector: 'lwm-report-cards',
    templateUrl: './report-cards.component.html',
    styleUrls: ['./report-cards.component.scss'],
    imports: [AbstractClosingViewComponent, MatButton]
})
export class ReportCardsComponent {
    private readonly reportCardEntryService = inject(ReportCardEntryService)
    private readonly loadingService = inject(LoadingService)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly reportCards = input.required<Readonly<number>>()
    readonly hasPermission = input.required<Readonly<boolean>>()

    readonly labworkUpdate = output<LabworkAtom>()
    readonly createReportCardEmitter = output<number>()

    private subs: Subscription[]

    constructor() {
        this.subs = []
    }

    createReportCards = () => {
        const create$ = this.reportCardEntryService.create(this.labwork().course.id, this.labwork().id)
        const spinning = withSpinning<number>(this.loadingService)

        const s = subscribe(
            spinning(create$),
            xs => this.createReportCardEmitter.emit(xs)
        )

        this.subs.push(s)
    }

    reportCardsAvailable = () => this.reportCards() > 0
}
