import {Component, DestroyRef, OnInit, computed, inject, signal, viewChild, WritableSignal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {catchError, EMPTY, merge, Observable, switchMap, tap} from 'rxjs'
import {NgTemplateOutlet} from '@angular/common'
import {LabworkAtom} from '../models/labwork.model'
import {ActivatedRoute} from '@angular/router'
import {LabworkService} from '../services/labwork.service'
import {TimetableAtom} from '../models/timetable'
import {fetchAssignmentEntries, fetchOrCreateTimetable} from './labwork-chain-view-model'
import {fetchLabwork$} from '../utils/component.utils'
import {TimetableService} from '../services/timetable.service'
import {ScheduleEntryService, SchedulePreview} from '../services/schedule-entry.service'
import {ScheduleEntryAtom} from '../models/schedule-entry.model'
import {MatStepper, MatStep, MatStepperPrevious, MatStepperNext} from '@angular/material/stepper'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {BlacklistService} from '../services/blacklist.service'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {hasCourseManagerPermission} from '../security/user-authority-resolver'
import {AssignmentEntry} from '../models/assignment-plan.model'
import {ReportCardsComponent} from './report-cards/create/report-cards.component'
import {ClosingComponent} from './report-cards/closing/closing.component'
import {SchedulePreviewComponent} from './schedule/preview/schedule-preview.component'
import {ScheduleComponent} from './schedule/view/schedule.component'
import {GroupImmutableComponent} from './group/list/group-immutable.component'
import {GroupPreviewComponent} from './group/preview/group-preview.component'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {TimetableBlacklistsEditComponent} from './timetable-blacklists/edit/timetable-blacklists-edit.component'
import {AbstractBlacklistTimetableViewComponent} from './abstract-blacklist-timetable-view/abstract-blacklist-timetable-view.component'
import {TimetableEditComponent} from './timetable/edit/timetable-edit.component'
import {AbstractTimetableViewComponent} from './abstract-timetable-view/abstract-timetable-view.component'
import {AssignmentPlanEditComponent} from './assignment-plan/edit/assignment-plan-edit.component'
import {AbstractAssignmentPlanViewComponent} from './abstract-assignment-plan-view/abstract-assignment-plan-view.component'
import {MatIcon} from '@angular/material/icon'
import {MatButton} from '@angular/material/button'

enum Step {
    assignments = 'Ablaufplan',
    timetable = 'Rahmenplan',
    blacklists = 'Geblockte Tage',
    groups = 'Gruppen',
    schedule = 'Staffelplan',
    closing = 'Abschluss'
}

@Component({
    selector: 'lwm-labwork-chain',
    templateUrl: './labwork-chain.component.html',
    styleUrls: ['./labwork-chain.component.scss'],
    imports: [NgTemplateOutlet, MatStepper, MatStep, MatButton, MatStepperPrevious, MatIcon, MatStepperNext, AbstractAssignmentPlanViewComponent, AssignmentPlanEditComponent, AbstractTimetableViewComponent, TimetableEditComponent, AbstractBlacklistTimetableViewComponent, TimetableBlacklistsEditComponent, AbstractHeaderComponent, GroupPreviewComponent, GroupImmutableComponent, ScheduleComponent, SchedulePreviewComponent, ClosingComponent, ReportCardsComponent]
})
export class LabworkChainComponent implements OnInit {
    private readonly route = inject(ActivatedRoute)
    private readonly labworkService = inject(LabworkService)
    private readonly timetableService = inject(TimetableService)
    private readonly blacklistService = inject(BlacklistService)
    private readonly scheduleEntryService = inject(ScheduleEntryService)
    private readonly assignmentPlanService = inject(AssignmentEntriesService)
    private readonly labworkApplicationService = inject(LabworkApplicationService)
    private readonly reportCardService = inject(ReportCardEntryService)
    private readonly destroyRef = inject(DestroyRef)

    readonly labwork = signal<Readonly<LabworkAtom> | undefined>(undefined)
    readonly timetable = signal<Readonly<TimetableAtom> | undefined>(undefined)
    readonly assignmentEntries = signal<Readonly<AssignmentEntry[]> | undefined>(undefined)
    readonly schedulePreview = signal<Readonly<SchedulePreview> | undefined>(undefined)
    readonly scheduleEntries = signal<Readonly<ScheduleEntryAtom[]> | undefined>(undefined)
    readonly applications = signal<Readonly<number> | undefined>(undefined)
    readonly reportCards = signal<Readonly<number> | undefined>(undefined)

    readonly Step = Step
    readonly steps = Object.values(Step)
    readonly stepper = viewChild.required(MatStepper)

    readonly hasPermission = computed(() => {
        const labwork = this.labwork()
        return !!labwork && hasCourseManagerPermission(this.route, labwork.course.id)
    })
    readonly hasSchedule = computed(() => !!this.scheduleEntries()?.length)
    readonly hasReportCardEntries = computed(() => (this.reportCards() ?? 0) > 0)
    readonly planLocked = computed(() =>
        !this.hasPermission() || !!this.schedulePreview() || this.hasSchedule() || this.hasReportCardEntries()
    )
    readonly scheduleLocked = computed(() =>
        !this.hasPermission() || (!this.schedulePreview() && this.hasSchedule())
    )
    readonly closingLocked = computed(() =>
        !this.hasPermission() || (this.scheduleLocked() && this.hasReportCardEntries())
    )

    isStepCompleted(step: Step) {
        switch (step) {
            case Step.groups: return !!this.schedulePreview() || this.hasSchedule()
            case Step.schedule: return this.hasSchedule()
            case Step.closing: return this.hasSchedule() && this.hasReportCardEntries()
            default: return true
        }
    }

    ngOnInit() {
        fetchLabwork$(this.route, this.labworkService).pipe(
            switchMap(labwork => {
                const courseId = labwork.course.id
                this.labwork.set(labwork)
                this.schedulePreview.set(undefined)

                return merge(
                    this.load(fetchAssignmentEntries(this.assignmentPlanService, labwork), this.assignmentEntries),
                    this.load(fetchOrCreateTimetable(this.timetableService, this.blacklistService, labwork), this.timetable),
                    this.load(this.labworkApplicationService.count(courseId, labwork.id), this.applications),
                    this.load(this.scheduleEntryService.getAllWithFilter(courseId, labwork.id), this.scheduleEntries),
                    this.load(this.reportCardService.count(courseId, labwork.id), this.reportCards)
                )
            }),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe()
    }

    // Each section can render independently. HTTP failures are reported by HttpService.
    private load<T>(request: Observable<T>, target: WritableSignal<T | undefined>) {
        target.set(undefined)
        return request.pipe(tap(value => target.set(value)), catchError(() => EMPTY))
    }

    deleteScheduleEntries = () => {
        this.scheduleEntries.set([])
        this.jumpToGroups()
    }

    createScheduleEntries = (es: ScheduleEntryAtom[]) => {
        this.scheduleEntries.set(es)
        this.schedulePreview.set(undefined)
    }

    deleteSchedulePreview = () => {
        this.schedulePreview.set(undefined)
        this.jumpToGroups()
    }

    private jumpToGroups() {
        this.stepper().selectedIndex = this.steps.indexOf(Step.groups)
    }
}
