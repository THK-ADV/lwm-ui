import {Component, DestroyRef, OnInit, inject, signal, viewChild, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {Observable} from 'rxjs'
import {LabworkAtom} from '../models/labwork.model'
import {ActivatedRoute} from '@angular/router'
import {LabworkService} from '../services/labwork.service'
import {foldUndefined, NotImplementedError, subscribe} from '../utils/functions'
import {TimetableAtom} from '../models/timetable'
import {
    fetchApplicationCount,
    fetchAssignmentEntries,
    fetchOrCreateTimetable,
    fetchReportCardEntryCount,
    fetchScheduleEntries
} from './labwork-chain-view-model'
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
import {TimetableBlacklistViewComponent} from './timetable-blacklists/view/timetable-blacklist-view.component'
import {TimetableEditComponent} from './timetable/edit/timetable-edit.component'
import {TimetableViewComponent} from './timetable/view/timetable-view.component'
import {AssignmentPlanEditComponent} from './assignment-plan/edit/assignment-plan-edit.component'
import {AssignmentPlanComponent} from './assignment-plan/view/assignment-plan.component'
import {MatIcon} from '@angular/material/icon'
import {MatButton} from '@angular/material/button'

enum Step {
    application,
    timetable,
    blacklists,
    groups,
    schedule,
    closing
}

type GroupViewMode = 'waitingForApplications' | 'waitingForPreview' | 'groupsPresent'

@Component({
    selector: 'lwm-labwork-chain',
    templateUrl: './labwork-chain.component.html',
    styleUrls: ['./labwork-chain.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatStepper, MatStep, MatButton, MatStepperPrevious, MatIcon, MatStepperNext, AssignmentPlanComponent, AssignmentPlanEditComponent, TimetableViewComponent, TimetableEditComponent, TimetableBlacklistViewComponent, TimetableBlacklistsEditComponent, AbstractHeaderComponent, GroupPreviewComponent, GroupImmutableComponent, ScheduleComponent, SchedulePreviewComponent, ClosingComponent, ReportCardsComponent]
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

    steps: Step[]

    readonly stepper = viewChild.required<MatStepper>('stepper')

    constructor() {
        this.steps = [
            Step.application,
            Step.timetable,
            Step.blacklists,
            Step.groups,
            Step.schedule,
            Step.closing
        ]
    }

    ngOnInit() {
        console.log('chain loaded')

        this.fetchChainData()
    }

    updateLabwork = (l: LabworkAtom) => {
        this.labwork.set(l)
    }

    updateTimetable = (t: TimetableAtom) => {
        this.timetable.set(t)
    }

    updateAssignmentEntries = (xs: Readonly<AssignmentEntry[]>) => {
        this.assignmentEntries.set(xs)
    }

    updateSchedulePreview = (p: SchedulePreview) => {
        this.schedulePreview.set(p)
    }

    deleteScheduleEntries = () => {
        this.scheduleEntries.set([])
        this.jumpToGroups()
    }

    deleteReportCards = () => {
        this.reportCards.set(0)
    }

    createScheduleEntries = (es: ScheduleEntryAtom[]) => {
        this.scheduleEntries.set(es)
        this.schedulePreview.set(undefined)
    }

    createReportCards = (n: number) => {
        this.reportCards.set(n)
    }

    deleteSchedulePreview = () => {
        this.schedulePreview.set(undefined)
        this.jumpToGroups()
    }

    private jumpToGroups = () => this.stepper().selectedIndex = Step.groups.valueOf()

    private fetchChainData = () => {
        this.subscribeUntilDestroyed(fetchLabwork$(this.route, this.labworkService), labwork => {
            this.labwork.set(labwork)

            this.subscribeUntilDestroyed(fetchAssignmentEntries(this.assignmentPlanService, labwork), xs => this.assignmentEntries.set(xs))
            this.subscribeUntilDestroyed(fetchOrCreateTimetable(this.timetableService, this.blacklistService, labwork), tt => this.timetable.set(tt))
            this.subscribeUntilDestroyed(fetchApplicationCount(this.labworkApplicationService, labwork), a => this.applications.set(a))
            this.subscribeUntilDestroyed(fetchScheduleEntries(this.scheduleEntryService, labwork), s => this.scheduleEntries.set(s))
            this.subscribeUntilDestroyed(fetchReportCardEntryCount(this.reportCardService, labwork), n => this.reportCards.set(n))
        })
    }

    private subscribeUntilDestroyed = <T>(o: Observable<T>, f: (t: T) => void) => {
        subscribe(o.pipe(takeUntilDestroyed(this.destroyRef)), f)
    }

    label = (step: Step): string => {
        switch (step) {
            case Step.application:
                return 'Ablaufplan'
            case Step.timetable:
                return 'Rahmenplan'
            case Step.blacklists:
                return 'Geblockte Tage'
            case Step.groups:
                return 'Gruppen'
            case Step.schedule:
                return 'Staffelplan'
            case Step.closing:
                return 'Abschluss'
        }
    }

    private next = (step: Step): Step | undefined => {
        return this.steps[step.valueOf() + 1]
    }

    private prev = (step: Step): Step | undefined => {
        return this.steps[step.valueOf() - 1]
    }

    hasNextButton = (step: Step): boolean => {
        return this.next(step) !== undefined
    }

    hasPrevButton = (step: Step): boolean => {
        return this.prev(step) !== undefined
    }

    isStepCompleted = (step: Step): boolean => {
        switch (step) {
            case Step.application:
            case Step.timetable:
            case Step.blacklists:
                return true
            case Step.groups:
                return this.hasSchedulePreview() || this.hasScheduleEntries()
            case Step.schedule:
                return this.hasScheduleEntries()
            case Step.closing:
                return this.isStepCompleted(Step.schedule) && this.hasReportCardEntries()
        }
    }

    hasPermission = (): boolean => hasCourseManagerPermission(this.route, this.labwork()!.course.id)

    isStepLocked = (step: Step): boolean => {
        if (!this.hasPermission()) {
            return true
        }

        switch (step) {
            case Step.application:
            case Step.timetable:
            case Step.blacklists:
                return this.hasSchedulePreview() || this.hasScheduleEntries() || this.hasReportCardEntries()
            case Step.groups:
                return NotImplementedError('use groupViewMode() instead')
            case Step.schedule:
                return !this.hasSchedulePreview() && this.hasScheduleEntries()
            case Step.closing:
                return this.isStepLocked(Step.schedule) && this.hasReportCardEntries()
        }
    }

    hasReportCardEntries = () => (this.reportCards() ?? 0) > 0

    private hasScheduleEntries = () => foldUndefined(this.scheduleEntries(), xs => xs.length > 0, () => false)

    private hasSchedulePreview = () => foldUndefined(this.schedulePreview(), () => true, () => false)

    groupViewMode = (): GroupViewMode => {
        if ((this.applications() ?? 0) > 0) {
            if (this.hasScheduleEntries()) {
                return this.groupsPresent()
            } else {
                return this.waitingForPreview()
            }
        } else {
            return this.waitingForApplications()
        }
    }

    waitingForApplications = (): GroupViewMode => 'waitingForApplications'

    waitingForPreview = (): GroupViewMode => 'waitingForPreview'

    groupsPresent = (): GroupViewMode => 'groupsPresent'
}
