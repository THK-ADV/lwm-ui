export type GroupStrategy = {min: number; max: number} | {count: number}

export interface SchedulePreviewConfig {
    strategy: GroupStrategy
    considerSemesterIndex: boolean
}
