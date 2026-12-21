import {Routes} from '@angular/router'
import {dashboardGuard} from './guards/dashboard.guard'
import {courseGuard, employeeStatusGuard, labworkGuard, manageCourseGuard} from './guards/employee-status.guard'
import {studentStatusGuard} from './guards/student-status.guard'
import {loadUser, resolveUser} from './security/user-context'
import {courseLabworkParamResolver} from './resolver/course-labwork-param-resolver'

const pages: Routes = [
    {
        path: 's',
        canActivate: [studentStatusGuard],
        runGuardsAndResolvers: 'always',
        children: [
            {
                path: 'reportCards/labworks/:lid/students/:sid',
                loadComponent: () =>
                    import('./dashboard/student-dashboard/student-reportcard/student-report-card.component').then(
                        m => m.StudentReportCardComponent
                    )
            },
            {
                path: 'courses/:cid/scheduleEntries/:sid',
                redirectTo: '/e/courses/:cid/scheduleEntries/:sid',
                pathMatch: 'full'
            },
            {
                path: '',
                loadComponent: () =>
                    import('./dashboard/student-dashboard/student-dashboard.component').then(
                        m => m.StudentDashboardComponent
                    )
            }
        ]
    },
    {
        path: 'e',
        children: [
            {
                path: '',
                canActivate: [employeeStatusGuard],
                runGuardsAndResolvers: 'always',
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
                        loadComponent: () =>
                            import('./dashboard/employee-dashboard/employee-dashboard.component').then(
                                m => m.EmployeeDashboardComponent
                            )
                    }
                ]
            },
            {
                path: 'courses/:cid',
                canActivate: [courseGuard],
                runGuardsAndResolvers: 'always',
                children: [
                    {
                        path: 'scheduleEntries/:sid',
                        loadComponent: () =>
                            import('./schedule-entry/schedule-entry.component').then(m => m.ScheduleEntryComponent)
                    },
                    {
                        path: 'semesters/:sid/statistics',
                        loadComponent: () =>
                            import('./report-card-evaluation/evaluation-visualisation/evaluation-visualisation.component').then(
                                m => m.EvaluationVisualisationComponent
                            )
                    },
                    {
                        path: 'labworks/:lid',
                        canActivate: [labworkGuard],
                        runGuardsAndResolvers: 'always',
                        children: [
                            {
                                path: 'applications',
                                loadComponent: () =>
                                    import('./labwork-application/labwork-application.component').then(
                                        m => m.LabworkApplicationComponent
                                    )
                            },
                            {
                                path: 'groups',
                                loadComponent: () => import('./groups/groups.component').then(m => m.GroupsComponent)
                            },
                            {
                                path: 'groups/:gid',
                                canActivate: [manageCourseGuard],
                                runGuardsAndResolvers: 'always',
                                loadComponent: () =>
                                    import('./groups/edit/group-edit.component').then(m => m.GroupEditComponent)
                            },
                            {
                                path: 'graduates',
                                resolve: {params: courseLabworkParamResolver},
                                loadComponent: () =>
                                    import('./report-card-evaluation/report-card-evaluation.component').then(
                                        m => m.ReportCardEvaluationComponent
                                    )
                            },
                            {
                                path: 'reportCardEntryType',
                                resolve: {params: courseLabworkParamResolver},
                                loadComponent: () =>
                                    import('./report-card-entry-type-batch-update/report-card-entry-type-batch-update.component').then(
                                        m => m.ReportCardEntryTypeBatchUpdateComponent
                                    )
                            },
                            {
                                path: 'chain',
                                loadComponent: () =>
                                    import('./labwork-chain/labwork-chain.component').then(m => m.LabworkChainComponent)
                            }
                        ]
                    },
                    {
                        path: '',
                        loadComponent: () => import('./labworks/labworks.component').then(m => m.LabworksComponent)
                    }
                ]
            }
        ]
    },
    {
        path: 'students/:sid',
        resolve: {user: resolveUser},
        runGuardsAndResolvers: 'always',
        loadComponent: () => import('./student-search/student-search.component').then(m => m.StudentSearchComponent)
    },
    {
        path: 'privacy',
        loadComponent: () => import('./nav/privacy/privacy.component').then(m => m.PrivacyComponent)
    },
    {
        path: '',
        pathMatch: 'full',
        children: [],
        canActivate: [dashboardGuard]
    },
    {
        path: '**',
        redirectTo: '',
        pathMatch: 'full'
    }
]

export const routes: Routes = [{path: '', canActivate: [loadUser], runGuardsAndResolvers: 'always', children: pages}]
