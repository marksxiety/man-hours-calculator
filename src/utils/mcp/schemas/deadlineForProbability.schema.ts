import { z } from 'zod';
import { taskInputSchema } from './task.schema.js';
import { MAX_TASKS } from '../limits.js';

/** Input/output contract for the `deadline_for_probability` MCP tool. */
export const deadlineForProbabilityInputSchema = z.object({
    tasks: z.array(taskInputSchema)
        .min(1, { error: 'At least one task is required.' })
        .max(MAX_TASKS, { error: `At most ${MAX_TASKS} tasks are allowed.` }),
    targetProbability: z.number()
        .gt(0, { error: 'Target probability must be greater than 0.' })
        .lt(1, { error: 'Target probability must be less than 1.' }),
});

export const deadlineForProbabilityOutputSchema = z.object({
    totalExpectedTime: z.number().finite(),
    totalStandardDeviation: z.number().finite(),
    zRequired: z.number().finite(),
    requiredTime: z.number().finite(),
});

export type DeadlineForProbabilityInput = z.infer<typeof deadlineForProbabilityInputSchema>;
export type DeadlineForProbabilityOutput = z.infer<typeof deadlineForProbabilityOutputSchema>;
