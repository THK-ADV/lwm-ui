import {Component, inject, Pipe} from '@angular/core'
import {AsyncPipe} from '@angular/common'
import {ActivatedRoute} from '@angular/router'
import {
    MatAccordion,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    MatExpansionPanelDescription,
    MatExpansionPanelContent
} from '@angular/material/expansion'
import {catchError, of, startWith, switchMap} from 'rxjs'
import {fetchStudentSearchDashboard, ReportCardEntryContent} from './students-view-model'
import {StudentMetadataComponent} from './student-metadata/student-metadata.component'
import {HttpService} from '../services/http.service'
import {User} from '../models/user.model'
import {UserContext} from '../security/user-context'
import {mapLastModified, mapTimeRange} from '../utils/http-utils'
import {ReportCardTableComponent} from '../report-card-table/report-card-table.component'
import {reportCardTable, ReportCardTableEntry} from '../report-card-table/report-card-table-utils'

// The lazy panel creates its table on first expansion and retains local edits when reopened.
@Pipe({name: 'reportCardTable'})
class ReportCardTablePipe {
    transform(rows: ReportCardEntryContent[], student: User, course: string, semester: string) {
        const labwork = {course, semester}
        return reportCardTable(
            rows.map(({annotations, reschedules, ...entry}) => ({
                entry: {...mapTimeRange(entry), student, labwork} as ReportCardTableEntry['entry'],
                annotationCount: annotations,
                reschedules: reschedules.map(move =>
                    mapLastModified(mapTimeRange(move))
                ) as ReportCardTableEntry['reschedules']
            }))
        )
    }
}

@Component({
    selector: 'lwm-student-search',
    templateUrl: './student-search.component.html',
    styleUrls: ['./student-search.component.scss'],
    imports: [
        StudentMetadataComponent,
        MatAccordion,
        MatExpansionPanel,
        MatExpansionPanelHeader,
        MatExpansionPanelTitle,
        MatExpansionPanelDescription,
        MatExpansionPanelContent,
        ReportCardTableComponent,
        ReportCardTablePipe,
        AsyncPipe
    ]
})
export class StudentSearchComponent {
    private readonly http = inject(HttpService)
    private readonly user = inject(UserContext)
    private readonly route = inject(ActivatedRoute)

    readonly auths = this.user.authorities
    readonly dashboard$ = this.route.paramMap.pipe(
        switchMap(params => {
            const sid = params.get('sid')
            if (!sid) return of(null)
            return fetchStudentSearchDashboard(this.http, sid).pipe(
                startWith(null),
                catchError(() => of('error' as const))
            )
        })
    )
}
