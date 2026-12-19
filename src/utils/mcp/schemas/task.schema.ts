import { z } from 'zod';

/** The task shape shared by every project-level MCP tool. */
export const taskInputSchema = z.object({
    name: z.string().optional(),
    optimistic: z.number().nonnegative({ error: 'Optimistic estimate must be a non-negative number.' }),
    mostLikely: z.number().nonnegative({ error: 'Most likely estimate must be a non-negative number.' }),
    pessimistic: z.number().nonnegative({ error: 'Pessimistic estimate must be a non-negative number.' }),
});

export const taskEstimateOutputSchema = z.object({
    name: z.string().optional(),
    expectedTime: z.number().finite(),
    standardDeviation: z.number().finite(),
    variance: z.number().finite(),
});

export type TaskInput = z.infer<typeof taskInputSchema>;
export type TaskEstimateOutput = z.infer<typeof taskEstimateOutputSchema>;