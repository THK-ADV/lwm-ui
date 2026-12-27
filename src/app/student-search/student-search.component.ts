import {Component, inject, Pipe} from '@angular/core'
import {rxResource, toSignal} from '@angular/core/rxjs-interop'
import {ActivatedRoute} from '@angular/router'
import {
    MatAccordion,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    MatExpansionPanelContent
} from '@angular/material/expansion'
import {ReportCardEntryContent, StudentSearchDashboard} from './students-view-model'
import {StudentMetadataComponent} from './student-metadata/student-metadata.component'
import {HttpService} from '../services/http.service'
import {User} from '../models/user.model'
import {UserContext} from '../security/user-context'
import {mapReportCardRescheduledAtomJSON, mapTimeRange} from '../utils/http-utils'
import {ReportCardTableComponent} from '../report-card-table/report-card-table.component'
import {reportCardTable} from '../report-card-table/report-card-table-utils'

// The lazy panel creates its table on first expansion and retains local edits when reopened.
@Pipe({name: 'reportCardTable'})
class ReportCardTablePipe {
    transform(rows: ReportCardEntryContent[], student: User, course: string, semester: string) {
        const labwork = {course, semester}
        return reportCardTable(
            rows.map(({annotations, reschedules, ...entry}) => ({
                entry: {...mapTimeRange(entry), student, labwork},
                annotationCount: annotations,
                reschedules: reschedules.map(mapReportCardRescheduledAtomJSON)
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
        MatExpansionPanelContent,
        ReportCardTableComponent,
        ReportCardTablePipe
    ]
})
export class StudentSearchComponent {
    private readonly http = inject(HttpService)
    private readonly params = toSignal(inject(ActivatedRoute).paramMap)

    readonly auths = inject(UserContext).authorities
    readonly dashboard = rxResource({
        params: () => this.params()?.get('sid') ?? undefined,
        stream: ({params: sid}) => this.http.getById<StudentSearchDashboard>('studentSearch', sid)
    })
}
