import { z } from 'zod';
import { taskEstimateOutputSchema, taskInputSchema } from './task.schema.js';
import { MAX_TASKS } from '../limits.js';

/** Input/output contract for the `estimate_project` MCP tool. */
const rangeSchema = z.tuple([z.number().finite(), z.number().finite()]);

export const estimateProjectInputSchema = z.object({
    tasks: z.array(taskInputSchema)
        .min(1, { error: 'At least one task is required.' })
        .max(MAX_TASKS, { error: `At most ${MAX_TASKS} tasks are allowed.` }),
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

export type EstimateProjectInput = z.infer<typeof estimateProjectInputSchema>;
export type EstimateProjectOutput = z.infer<typeof estimateProjectOutputSchema>;
