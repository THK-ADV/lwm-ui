import {Component, DestroyRef, OnInit, computed, inject, signal, viewChild, WritableSignal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {catchError, defer, EMPTY, finalize, merge, Observable, of, shareReplay, switchMap, tap} from 'rxjs'
import {LabworkAtom} from '../models/labwork.model'
import {ActivatedRoute} from '@angular/router'
import {LabworkService} from '../services/labwork.service'
import {TimetableAtom} from '../models/timetable'
import {fetchOrCreateTimetable} from './labwork-chain-view-model'
import {TimetableService} from '../services/timetable.service'
import {LabworkScheduleEntry, ScheduleEntryService, SchedulePreview} from '../services/schedule-entry.service'
import {MatStepper, MatStep, MatStepperIcon, MatStepperPrevious, MatStepperNext} from '@angular/material/stepper'
import {AssignmentEntriesService} from '../services/assignment-entries.service'
import {BlacklistService} from '../services/blacklist.service'
import {LabworkApplicationService} from '../services/labwork-application.service'
import {ReportCardEntryService} from '../services/report-card-entry.service'
import {UserContext} from '../security/user-context'
import {AssignmentEntry} from '../models/assignment-plan.model'
import {ReportCardsComponent} from './report-cards/report-cards.component'
import {SchedulePreviewComponent} from './schedule/preview/schedule-preview.component'
import {ScheduleComponent} from './schedule/view/schedule.component'
import {AbstractGroupViewComponent} from './abstract-group-view/abstract-group-view.component'
import {GroupPreviewComponent} from './group/preview/group-preview.component'
import {AbstractHeaderComponent} from '../abstract-header/abstract-header.component'
import {TimetableBlacklistsComponent} from './timetable-blacklists/timetable-blacklists.component'
import {TimetableEditComponent} from './timetable/edit/timetable-edit.component'
import {AssignmentPlanComponent} from './assignment-plan/assignment-plan.component'
import {MatIcon} from '@angular/material/icon'
import {MatButton} from '@angular/material/button'
import {LabworkHeaderComponent} from '../labwork-header/labwork-header.component'
import {injectPhone} from '../utils/breakpoints'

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
    imports: [
        LabworkHeaderComponent,
        MatStepper,
        MatStep,
        MatStepperIcon,
        MatButton,
        MatStepperPrevious,
        MatIcon,
        MatStepperNext,
        AssignmentPlanComponent,
        TimetableEditComponent,
        TimetableBlacklistsComponent,
        AbstractHeaderComponent,
        GroupPreviewComponent,
        AbstractGroupViewComponent,
        ScheduleComponent,
        SchedulePreviewComponent,
        ReportCardsComponent
    ]
})
export class LabworkChainComponent implements OnInit {
    private readonly user = inject(UserContext)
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
    readonly scheduleEntries = signal<Readonly<LabworkScheduleEntry[]> | undefined>(undefined)
    readonly applications = signal<number | undefined>(undefined)
    readonly reportCards = signal<number | undefined>(undefined)

    protected readonly phone = injectPhone()
    readonly Step = Step
    readonly steps = Object.values(Step)
    readonly stepper = viewChild.required(MatStepper)

    readonly hasPermission = computed(() => {
        const labwork = this.labwork()
        return !!labwork && this.user.canManageCourse(labwork.course.id)
    })
    readonly hasSchedule = computed(() => !!this.scheduleEntries()?.length)
    readonly hasReportCardEntries = computed(() => (this.reportCards() ?? 0) > 0)
    readonly planLocked = computed(
        () =>
            !this.hasPermission() ||
            this.scheduleEntries() === undefined ||
            this.reportCards() === undefined ||
            !!this.schedulePreview() ||
            this.hasSchedule() ||
            this.hasReportCardEntries()
    )

    private readonly savingTimetable = signal(false)
    readonly canEditTimetable = computed(() => !this.planLocked() && !this.savingTimetable())

    // Saving recreates the entries, so a queued calendar index could refer to a different entry.
    saveTimetable(source: Readonly<TimetableAtom>, change: () => Observable<TimetableAtom>) {
        if (!this.canEditTimetable() || this.timetable() !== source) return
        this.savingTimetable.set(true)
        // Let two-step blacklist writes finish even after navigation.
        defer(change)
            .pipe(
                // A fresh reference also resets optimistic FullCalendar moves and the date picker.
                catchError(() => of({...source})),
                finalize(() => this.savingTimetable.set(false))
            )
            .subscribe(saved => {
                if (this.timetable() === source) this.timetable.set(saved)
            })
    }

    isStepCompleted(step: Step) {
        switch (step) {
            case Step.groups:
                return !!this.schedulePreview() || this.hasSchedule()
            case Step.schedule:
                return this.hasSchedule()
            case Step.closing:
                return this.hasSchedule() && this.hasReportCardEntries()
            default:
                return true
        }
    }

    // The first steps can be passed without any content, which must not look as if they were done.
    isStepFilled(step: Step) {
        switch (step) {
            case Step.assignments:
                return !!this.assignmentEntries()?.length
            case Step.timetable:
                return !!this.timetable()?.entries.length
            case Step.blacklists:
                return this.hasSchedule()
            default:
                return this.isStepCompleted(step)
        }
    }

    ngOnInit() {
        this.route.paramMap
            .pipe(
                switchMap(params => {
                    const course = params.get('cid')!
                    const id = params.get('lid')!
                    const labwork = this.labworkService
                        .get(course, id)
                        .pipe(shareReplay({bufferSize: 1, refCount: true}))
                    const timetable = fetchOrCreateTimetable(
                        this.timetableService,
                        this.blacklistService,
                        course,
                        id,
                        labwork
                    )
                    this.schedulePreview.set(undefined)

                    return merge(
                        this.load(labwork, this.labwork),
                        this.load(this.assignmentPlanService.getAll(course, id), this.assignmentEntries),
                        this.load(timetable, this.timetable),
                        this.load(this.labworkApplicationService.count(course, id), this.applications),
                        this.load(this.scheduleEntryService.getAll(course, id), this.scheduleEntries),
                        this.load(this.reportCardService.count(course, id), this.reportCards)
                    )
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe()
    }

    // Each section can render independently. HTTP failures are reported by HttpService.
    private load<T>(request: Observable<T>, target: WritableSignal<T | undefined>) {
        target.set(undefined)
        return request.pipe(
            tap(value => target.set(value)),
            catchError(() => EMPTY)
        )
    }

    deleteScheduleEntries = () => {
        this.scheduleEntries.set([])
        if (this.hasReportCardEntries()) {
            this.reportCards.set(0)
            this.labwork.update(labwork => labwork && {...labwork, published: false})
        }
        this.jumpToGroups()
    }

    createScheduleEntries = (es: LabworkScheduleEntry[]) => {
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
