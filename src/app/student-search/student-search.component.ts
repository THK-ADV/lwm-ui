import {Component, inject, Pipe} from '@angular/core'
import {AsyncPipe} from '@angular/common'
import {ActivatedRoute} from '@angular/router'
import {MatAccordion, MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelContent} from '@angular/material/expansion'
import {EMPTY, map, switchMap} from 'rxjs'
import {CourseContent, fetchStudentSearchDashboard, ReportCardEntryContent} from './students-view-model'
import {StudentMetadataComponent} from './student-metadata/student-metadata.component'
import {HttpService} from '../services/http.service'
import {UserContext} from '../security/user-context'
import {mapReportCardRescheduledAtomJSON, mapTimeRange} from '../utils/http-utils'
import {ReportCardTableComponent} from '../report-card-table/report-card-table.component'
import {reportCardTable} from '../report-card-table/report-card-table-utils'
import {partition} from '../utils/functions'

// The lazy panel creates its table on first expansion and retains local edits when reopened.
@Pipe({name: 'reportCardTable'})
class ReportCardTablePipe {
    transform(rows: ReportCardEntryContent[]) {
        return reportCardTable(rows.map(({reportCardEntry, annotations, reschedules}) => ({
            entry: mapTimeRange(reportCardEntry),
            annotationCount: annotations.length,
            reschedules: reschedules.map(mapReportCardRescheduledAtomJSON)
        })))
    }
}

@Component({
    selector: 'lwm-student-search',
    templateUrl: './student-search.component.html',
    styleUrls: ['./student-search.component.scss'],
    imports: [StudentMetadataComponent, MatAccordion, MatExpansionPanel, MatExpansionPanelHeader,
        MatExpansionPanelTitle, MatExpansionPanelContent, ReportCardTableComponent, ReportCardTablePipe, AsyncPipe]
})
export class StudentSearchComponent {
    private readonly http = inject(HttpService)
    private readonly user = inject(UserContext)
    private readonly route = inject(ActivatedRoute)

    readonly auths = this.user.authorities
    readonly dashboard$ = this.route.paramMap.pipe(
        switchMap(params => {
            const sid = params.get('sid')
            return sid ? fetchStudentSearchDashboard(this.http, sid) : EMPTY
        }),
        map(dashboard => {
            const isCurrent = (course: CourseContent) =>
                course.labworks.some(({labwork}) => labwork.semester.id === dashboard.semester.id)
            const [current, previous] = partition(dashboard.courses, isCurrent)
            return {...dashboard, courses: [...current.reverse(), ...previous]}
        })
    )
}
