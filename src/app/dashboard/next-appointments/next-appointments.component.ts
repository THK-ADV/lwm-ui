import {Component, computed, inject, input} from '@angular/core'
import {DatePipe, SlicePipe} from '@angular/common'
import {ActivatedRoute, RouterLink} from '@angular/router'
import {DashboardSemester} from '../../models/dashboard.model'
import {formatTime} from '../../utils/lwmdate-adapter'
import {injectNow} from '../../utils/now'
import {nextAppointments, SemesterAppointment} from '../appointments'

/** Names the semester and lists the appointments of the next day that has some. */
@Component({
    selector: 'lwm-next-appointments',
    templateUrl: './next-appointments.component.html',
    styleUrls: ['./next-appointments.component.scss'],
    imports: [RouterLink, DatePipe, SlicePipe]
})
export class NextAppointmentsComponent {
    private readonly now = injectNow()
    protected readonly route = inject(ActivatedRoute)
    protected readonly formatTime = formatTime
    protected readonly visible = 4

    readonly semester = input.required<DashboardSemester>()
    /** Sorted by time */
    readonly appointments = input.required<readonly SemesterAppointment[]>()

    protected readonly next = computed(() => nextAppointments(this.appointments(), this.now()))
    protected readonly nextDay = computed(() => {
        const date = this.next()[0]?.date
        if (!date) return undefined
        const now = this.now()
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        // Rounding absorbs the hour that daylight saving adds or takes.
        const days = Math.round((date.getTime() - today.getTime()) / (24 * 3600 * 1000))
        return {date, relative: days === 0 ? 'Heute' : days === 1 ? 'Morgen' : undefined}
    })

    protected describe = ({topic, room, group}: SemesterAppointment) =>
        [topic, `Raum ${room}`, group && `Gruppe ${group}`].filter(Boolean).join(', ')
}
