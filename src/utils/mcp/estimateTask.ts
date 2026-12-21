import type { EstimateTaskInput, EstimateTaskOutput } from './schemas/index.js';
import { calculateExpectedTime } from '../calculateExpectedTime.js';
import { calculateStandardDeviation } from '../calculateStandardDeviation.js';
import { calculateVariance } from '../calculateVariance.js';
import { estimateIssueMessage, EstimateOrderError, validateEstimateOrder } from '../validateEstimates.js';

/**
 * PERT estimate for a single task.
 *
 * Derives expected time, standard deviation and variance from the three-point
 * estimate (optimistic / most likely / pessimistic).
 *
 * @throws RangeError when the estimates are out of order, i.e.
 *   optimistic > mostLikely or mostLikely > pessimistic.
 */
export function estimateTask(input: EstimateTaskInput): EstimateTaskOutput {
    const validation = validateEstimateOrder(
        input.optimistic,
        input.mostLikely,
        input.pessimistic,
    );

    if (!validation.valid) {
        throw new EstimateOrderError(validation.issues.map(estimateIssueMessage).join(' '));
    }

    const task = {
        taskName: '',
        milestone: '',
        description: '',
        optimistic: input.optimistic,
        mostLikely: input.mostLikely,
        pessimistic: input.pessimistic,
    };

    const standardDeviation = calculateStandardDeviation(task);
    const expectedTime = calculateExpectedTime(task);
    const variance = calculateVariance(standardDeviation);

    return {
        expectedTime,
        standardDeviation,
        variance,
    };
}
