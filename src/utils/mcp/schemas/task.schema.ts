import { z } from 'zod';
import { MAX_ESTIMATE, MAX_TASK_NAME_LENGTH } from '../limits.js';

/** The task shape shared by every project-level MCP tool. */
export const taskInputSchema = z.object({
    name: z.string()
        .max(MAX_TASK_NAME_LENGTH, {
            error: `Task name must be at most ${MAX_TASK_NAME_LENGTH} characters.`,
        })
        .optional(),
    optimistic: z.number()
        .nonnegative({ error: 'Optimistic estimate must be a non-negative number.' })
        .max(MAX_ESTIMATE, { error: `Optimistic estimate must not exceed ${MAX_ESTIMATE}.` }),
    mostLikely: z.number()
        .nonnegative({ error: 'Most likely estimate must be a non-negative number.' })
        .max(MAX_ESTIMATE, { error: `Most likely estimate must not exceed ${MAX_ESTIMATE}.` }),
    pessimistic: z.number()
        .nonnegative({ error: 'Pessimistic estimate must be a non-negative number.' })
        .max(MAX_ESTIMATE, { error: `Pessimistic estimate must not exceed ${MAX_ESTIMATE}.` }),
});

export const taskEstimateOutputSchema = z.object({
    name: z.string().optional(),
    expectedTime: z.number().finite(),
    standardDeviation: z.number().finite(),
    variance: z.number().finite(),
});

export type TaskInput = z.infer<typeof taskInputSchema>;
export type TaskEstimateOutput = z.infer<typeof taskEstimateOutputSchema>;
