import {Component, DestroyRef, inject, input, output} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'
import {LabworkAtom} from '../../models/labwork.model'
import {LabworkService} from '../../services/labwork.service'
import {LoadingService} from '../../services/loading.service'
import {ReportCardEntryService} from '../../services/report-card-entry.service'

@Component({
    selector: 'lwm-report-cards',
    templateUrl: './report-cards.component.html',
    imports: [AbstractHeaderComponent, MatButton]
})
export class ReportCardsComponent {
    private readonly reportCardService = inject(ReportCardEntryService)
    private readonly labworkService = inject(LabworkService)
    private readonly loadingService = inject(LoadingService)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = input.required<Readonly<LabworkAtom>>()
    readonly reportCards = input.required<number>()
    readonly hasPermission = input.required<boolean>()
    readonly labworkUpdate = output<LabworkAtom>()
    readonly created = output<number>()

    create() {
        const {course, id} = this.labwork()
        this.reportCardService
            .create(course.id, id)
            .pipe(this.loadingService.withSpinning())
            .subscribe(count => {
                if (!this.destroyRef.destroyed) this.created.emit(count)
            })
    }

    publish() {
        const {course, degree, semester, id, label, description, subscribable} = this.labwork()
        const body = {
            label,
            description,
            subscribable,
            published: true,
            course: course.id,
            degree: degree.id,
            semester: semester.id
        }
        this.labworkService.update(course.id, body, id).subscribe(labwork => {
            if (!this.destroyRef.destroyed) this.labworkUpdate.emit(labwork)
        })
    }
}
