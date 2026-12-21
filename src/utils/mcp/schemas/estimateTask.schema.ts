import { z } from 'zod';
import { MAX_ESTIMATE } from '../limits.js';

/** Input/output contract for the `estimate_task` MCP tool. */
export const estimateTaskInputSchema = z.object({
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

export const estimateTaskOutputSchema = z.object({
    expectedTime: z.number().finite(),
    standardDeviation: z.number().finite(),
    variance: z.number().finite(),
});

export type EstimateTaskInput = z.infer<typeof estimateTaskInputSchema>;
export type EstimateTaskOutput = z.infer<typeof estimateTaskOutputSchema>;
