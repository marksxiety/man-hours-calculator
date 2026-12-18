import { z } from 'zod';

/** Input/output contract for the `estimate_project` MCP tool. */
const rangeSchema = z.tuple([z.number().finite(), z.number().finite()]);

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

export const estimateProjectInputSchema = z.object({
    tasks: z.array(taskInputSchema).min(1, { error: 'At least one task is required.' }),
});

export const estimateProjectOutputSchema = z.object({
    tasks: z.array(taskEstimateOutputSchema),
    totalExpectedTime: z.number().finite(),
    totalVariance: z.number().finite(),
    totalStandardDeviation: z.number().finite(),
    confidenceIntervals: z.object({
        oneSigma: rangeSchema,
        twoSigma: rangeSchema,
        threeSigma: rangeSchema,
    }),
});

export type TaskInput = z.infer<typeof taskInputSchema>;
export type TaskEstimateOutput = z.infer<typeof taskEstimateOutputSchema>;
export type EstimateProjectInput = z.infer<typeof estimateProjectInputSchema>;
export type EstimateProjectOutput = z.infer<typeof estimateProjectOutputSchema>;