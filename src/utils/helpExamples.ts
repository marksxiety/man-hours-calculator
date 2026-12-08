import type { HelpTable } from '@/types'

/**
 * Hours of development per working day.
 *
 * Update this single value to match how many hours your team actually
 * completes per day — the target-time examples below are derived from it.
 */
export const HOURS_PER_WORKDAY = 8

/**
 * Per-field conversion examples. Each tooltip shows only its own estimate so
 * the three-point set is not repeated in every card. 40 minutes is 0.67 hours
 * (40 ÷ 60), not 0.45.
 */
export const OPTIMISTIC_EXAMPLES: HelpTable = {
    columns: ['Duration', 'Enter O'],
    rows: [
        ['2 hours', '2.0'],
        ['1 hour 30 minutes', '1.5'],
    ],
}

export const MOST_LIKELY_EXAMPLES: HelpTable = {
    columns: ['Duration', 'Enter M'],
    rows: [
        ['4 hours', '4.0'],
        ['40 minutes', '0.67'],
    ],
}

export const PESSIMISTIC_EXAMPLES: HelpTable = {
    columns: ['Duration', 'Enter P'],
    rows: [
        ['8 hours', '8.0'],
        ['8 hours 30 minutes', '8.5'],
    ],
}

/**
 * Days converted into total project hours, using HOURS_PER_WORKDAY.
 */
export const TARGET_DAY_TABLE: HelpTable = {
    columns: ['Days', 'Hours / day', 'Total hours'],
    rows: [1, 3, 5, 7, 10].map((days) => [
        String(days),
        String(HOURS_PER_WORKDAY),
        String(days * HOURS_PER_WORKDAY),
    ]),
}
