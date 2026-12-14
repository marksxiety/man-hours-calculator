import { z } from 'zod';
import { calculateExpectedTime } from '../calculateExpectedTime';
import { calculateStandardDeviation } from '../calculateStandardDeviation';
import { calculateVariance } from '../calculateVariance';
import { estimateIssueMessage, validateEstimateOrder } from '../validateEstimates';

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

export function estimateTask(input: EstimateTaskInput): EstimateTaskOutput {
    const validation = validateEstimateOrder(
        input.optimistic,
        input.mostLikely,
        input.pessimistic,
    );

    if (!validation.valid) {
        throw new RangeError(validation.issues.map(estimateIssueMessage).join(' '));
    }

    const task = {
        taskName: '',
        milestone: '',
        description: '',
        ...input,
    };

    const standardDeviation = calculateStandardDeviation(task);

    return {
        expectedTime: calculateExpectedTime(task),
        standardDeviation,
        variance: calculateVariance(standardDeviation),
    };
}