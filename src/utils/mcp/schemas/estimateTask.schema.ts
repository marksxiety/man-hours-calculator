import { z } from 'zod';

/** Input/output contract for the `estimate_task` MCP tool. */
export const estimateTaskInputSchema = z.object({
    optimistic: z.number().nonnegative({
        error: 'Optimistic estimate must be a non-negative number.',
    }),
    mostLikely: z.number().nonnegative({
        error: 'Most likely estimate must be a non-negative number.',
    }),
    pessimistic: z.number().nonnegative({
        error: 'Pessimistic estimate must be a non-negative number.',
    }),
});

export const estimateTaskOutputSchema = z.object({
    expectedTime: z.number().finite(),
    standardDeviation: z.number().finite(),
    variance: z.number().finite(),
});

export type EstimateTaskInput = z.infer<typeof estimateTaskInputSchema>;
export type EstimateTaskOutput = z.infer<typeof estimateTaskOutputSchema>;