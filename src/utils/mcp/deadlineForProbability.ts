import { calculateInverseNormalCDF } from '../calculateInverseNormalCDF.js';
import { buildProjectTasks } from './projectTotals.js';
import type {
    DeadlineForProbabilityInput,
    DeadlineForProbabilityOutput,
} from './schemas/index.js';

/**
 * Calculates the project duration needed for a target on-time probability.
 *
 * Uses the inverse normal CDF of `targetProbability` (the z-score required) and
 * places it `zRequired` project standard deviations above the expected total:
 * requiredTime = totalExpectedTime + zRequired × totalStandardDeviation.
 *
 * @throws RangeError when any task's estimates are out of order.
 */
export function deadlineForProbability(
    input: DeadlineForProbabilityInput,
): DeadlineForProbabilityOutput {
    const { totalExpectedTime, totalStandardDeviation } = buildProjectTasks(input.tasks);

    const zRequired = calculateInverseNormalCDF(input.targetProbability);

    return {
        totalExpectedTime,
        totalStandardDeviation,
        zRequired,
        requiredTime: totalExpectedTime + zRequired * totalStandardDeviation,
    };
}
