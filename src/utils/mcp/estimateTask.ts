import type { EstimateTaskInput, EstimateTaskOutput } from './schemas';
import { calculateExpectedTime } from '../calculateExpectedTime';
import { calculateStandardDeviation } from '../calculateStandardDeviation';
import { calculateVariance } from '../calculateVariance';
import { estimateIssueMessage, validateEstimateOrder } from '../validateEstimates';


// PERT estimate for a SINGLE task only
// Derived from expected time, standard deviation, and variance calculations 
// From the three-point estimation technique (optimistic, most likely, pessimistic)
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