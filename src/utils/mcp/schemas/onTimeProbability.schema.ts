import { z } from 'zod';
import { taskInputSchema } from './task.schema.js';
import { MAX_ESTIMATE, MAX_TASKS } from '../limits.js';

/** Input/output contract for the `on_time_probability` MCP tool. */
export const onTimeProbabilityInputSchema = z.object({
    tasks: z.array(taskInputSchema)
        .min(1, { error: 'At least one task is required.' })
        .max(MAX_TASKS, { error: `At most ${MAX_TASKS} tasks are allowed.` }),
    desiredTime: z.number().nonnegative({
        error: 'Desired time must be a non-negative number.',
    }).max(MAX_ESTIMATE, { error: `Desired time must not exceed ${MAX_ESTIMATE}.` }),
});

export const onTimeProbabilityOutputSchema = z.object({
    totalExpectedTime: z.number().finite(),
    totalVariance: z.number().finite(),
    zScore: z.number().finite().nullable(),
    probability: z.number().min(0).max(1),
    note: z.string().optional(),
});

export type OnTimeProbabilityInput = z.infer<typeof onTimeProbabilityInputSchema>;
export type OnTimeProbabilityOutput = z.infer<typeof onTimeProbabilityOutputSchema>;
