export type GroupStrategy =
    | {kind: 'min-max', min: number, max: number}
    | {kind: 'count', count: number}

export interface SchedulePreviewConfig {
    strategy: GroupStrategy
    considerSemesterIndex: boolean
}
