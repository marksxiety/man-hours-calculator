import type { PERTTaskResult } from './task.js'

export interface StoredState {
    tasks: PERTTaskResult[]
    targetDuration: number | null
    targetDurationEdited: boolean
    retainMilestone: boolean
    deleteWarning: boolean
    resetWarning: boolean
}
