import {Routes} from '@angular/router'
import {dashboardGuard} from './guards/dashboard.guard'
import {employeeStatusGuard} from './guards/employee-status.guard'
import {studentStatusGuard} from './guards/student-status.guard'
import {userAuthorityResolver} from './security/user-authority-resolver'
import {courseLabworkParamResolver} from './resolver/course-labwork-param-resolver'
import {EntryPageComponent} from './entry-page/entry-page.component'

export const routes: Routes = [
    {
        path: 's',
        canActivate: [studentStatusGuard],
        children: [
            {
                path: 'reportCards/labworks/:lid/students/:sid',
                loadComponent: () => import('./dashboard/student-dashboard/student-reportcard/student-report-card.component')
                    .then(m => m.StudentReportCardComponent)
            },
            {
                path: 'courses/:cid/scheduleEntries/:sid',
                resolve: {userAuths: userAuthorityResolver},
                loadComponent: () => import('./schedule-entry/schedule-entry.component')
                    .then(m => m.ScheduleEntryComponent)
            },
            {
                path: '',
                loadComponent: () => import('./dashboard/student-dashboard/student-dashboard.component')
                    .then(m => m.StudentDashboardComponent)
            }
        ]
    },
    {
        path: 'e',
        canActivate: [employeeStatusGuard],
        children: [
            {
                path: 'users',
                loadComponent: () => import('./user/user.component').then(m => m.UserComponent)
            },
            {
                path: 'modules',
                loadComponent: () => import('./course/course.component').then(m => m.CourseComponent)
            },
            {
                path: 'rooms',
                loadComponent: () => import('./room/room.component').then(m => m.RoomComponent)
            },
            {
                path: 'degrees',
                loadComponent: () => import('./degree/degree.component').then(m => m.DegreeComponent)
            },
            {
                path: 'semesters',
                loadComponent: () => import('./semester/semester.component').then(m => m.SemesterComponent)
            },
            {
                path: 'blacklists',
                loadComponent: () => import('./blacklist/blacklist.component').then(m => m.BlacklistComponent)
            },
            {
                path: '',
                loadComponent: () => import('./dashboard/employee-dashboard/employee-dashboard.component')
                    .then(m => m.EmployeeDashboardComponent)
            },
            {
                path: 'courses/:cid',
                children: [
                    {
                        path: 'scheduleEntries/:sid',
                        resolve: {userAuths: userAuthorityResolver},
                        loadComponent: () => import('./schedule-entry/schedule-entry.component')
                            .then(m => m.ScheduleEntryComponent)
                    },
                    {
                        path: 'semesters/:sid/statistics',
                        resolve: {userAuths: userAuthorityResolver},
                        loadComponent: () => import('./report-card-evaluation/evaluation-visualisation/evaluation-visualisation.component')
                            .then(m => m.EvaluationVisualisationComponent)
                    },
                    {
                        path: 'labworks/:lid/applications',
                        resolve: {userAuths: userAuthorityResolver},
                        loadComponent: () => import('./labwork-application/labwork-application.component')
                            .then(m => m.LabworkApplicationComponent)
                    },
                    {
                        path: 'labworks/:lid/groups',
                        resolve: {userAuths: userAuthorityResolver},
                        loadComponent: () => import('./groups/groups.component').then(m => m.GroupsComponent)
                    },
                    {
                        path: 'labworks/:lid/groups/:gid',
                        resolve: {userAuths: userAuthorityResolver},
                        loadComponent: () => import('./groups/edit/group-edit.component').then(m => m.GroupEditComponent)
                    },
                    {
                        path: 'labworks/:lid/graduates',
                        resolve: {userAuths: userAuthorityResolver, params: courseLabworkParamResolver},
                        loadComponent: () => import('./report-card-evaluation/report-card-evaluation.component')
                            .then(m => m.ReportCardEvaluationComponent)
                    },
                    {
                        path: 'labworks/:lid/reportCardEntryType',
                        resolve: {userAuths: userAuthorityResolver, params: courseLabworkParamResolver},
                        loadComponent: () => import('./report-card-entry-type-batch-update/report-card-entry-type-batch-update.component')
                            .then(m => m.ReportCardEntryTypeBatchUpdateComponent)
                    },
                    {
                        path: 'labworks/:lid/chain',
                        resolve: {userAuths: userAuthorityResolver},
                        children: [
                            {
                                path: '',
                                loadComponent: () => import('./labwork-chain/labwork-chain.component')
                                    .then(m => m.LabworkChainComponent)
                            }
                        ]
                    },
                    {
                        path: '',
                        resolve: {userAuths: userAuthorityResolver},
                        loadComponent: () => import('./labworks/labworks.component').then(m => m.LabworksComponent)
                    }
                ]
            }
        ]
    },
    {
        path: 'students/:sid',
        resolve: {userAuths: userAuthorityResolver},
        loadComponent: () => import('./student-search/student-search.component').then(m => m.StudentSearchComponent)
    },
    {
        path: 'privacy',
        loadComponent: () => import('./nav/privacy/privacy.component').then(m => m.PrivacyComponent)
    },
    {
        path: 'release-notes',
        loadComponent: () => import('./nav/release-notes/release-notes.component').then(m => m.ReleaseNotesComponent)
    },
    {
        path: '',
        component: EntryPageComponent,
        canActivate: [dashboardGuard]
    },
    {
        path: '**',
        redirectTo: '',
        pathMatch: 'full'
    }
]
