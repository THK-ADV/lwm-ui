import {TimeRange, TimeRangeJSON} from './time.model'

export interface Blacklist extends TimeRange {
    label: string
    global: boolean
    id: string
}

export interface BlacklistProtocol extends TimeRangeJSON {
    label: string
    global: boolean
}

export interface BlacklistJSON extends BlacklistProtocol {
    id: string
}
