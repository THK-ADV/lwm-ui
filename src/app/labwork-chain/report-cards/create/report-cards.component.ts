import {Component, inject, input, output, ChangeDetectionStrategy} from '@angular/core'
import {LabworkAtom} from '../../../models/labwork.model'
import {ReportCardEntryService} from '../../../services/report-card-entry.service'
import {subscribe} from '../../../utils/functions'
import {LoadingService, withSpinning} from '../../../services/loading.service'
import {MatButton} from '@angular/material/button'
import {AbstractClosingViewComponent} from '../../abstract-closing-view/abstract-closing-view.component'

@Component({
    selector: 'lwm-report-cards',
    templateUrl: './report-cards.component.html',
    styleUrls: ['./report-cards.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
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

    createReportCards = () => {
        const create$ = this.reportCardEntryService.create(this.labwork().course.id, this.labwork().id)
        const spinning = withSpinning<number>(this.loadingService)

        // one-shot request: completes on its own and must not be cancelled if the view is closed meanwhile
        subscribe(
            spinning(create$),
            xs => this.createReportCardEmitter.emit(xs)
        )
    }

    reportCardsAvailable = () => this.reportCards() > 0
}
