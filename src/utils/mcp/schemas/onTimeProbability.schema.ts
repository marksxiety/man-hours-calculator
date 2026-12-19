import { z } from 'zod';
import { taskInputSchema } from './task.schema';

/** Input/output contract for the `on_time_probability` MCP tool. */
export const onTimeProbabilityInputSchema = z.object({
    tasks: z.array(taskInputSchema).min(1, { error: 'At least one task is required.' }),
    desiredTime: z.number().nonnegative({
        error: 'Desired time must be a non-negative number.',
    }),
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