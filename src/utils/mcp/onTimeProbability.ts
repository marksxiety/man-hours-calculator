import { calculateProbability } from '../calculateProbability.js';
import { calculateZScore } from '../calculateZScore.js';
import { buildProjectTasks } from './projectTotals.js';
import type { OnTimeProbabilityInput, OnTimeProbabilityOutput } from './schemas/index.js';

/**
 * Probability of finishing the whole project within `desiredTime`.
 *
 * Uses the normal approximation: z = (desiredTime - totalExpectedTime) / totalσ
 * and probability = Φ(z), computed over the summed project totals.
 *
 * When total variance is 0 the z-score is undefined (division by zero), so the
 * result is reported as certain/impossible with a `note` instead of Infinity.
 *
 * @throws RangeError when any task's estimates are out of order.
 */
export function onTimeProbability(input: OnTimeProbabilityInput): OnTimeProbabilityOutput {
    const { totalExpectedTime, totalVariance } = buildProjectTasks(input.tasks);

    if (totalVariance === 0) {
        const isCertain = input.desiredTime >= totalExpectedTime;
        return {
            totalExpectedTime,
            totalVariance,
            zScore: null,
            probability: isCertain ? 1 : 0,
            note: isCertain
                ? `No uncertainty: total variance is 0, so the project takes exactly ${totalExpectedTime} and the deadline is certain.`
                : `No uncertainty: total variance is 0, so the project takes exactly ${totalExpectedTime}, which is later than the desired time of ${input.desiredTime}.`,
        };
    }

    const zScore = calculateZScore(input.desiredTime, totalExpectedTime, totalVariance);

    return {
        totalExpectedTime,
        totalVariance,
        zScore,
        probability: calculateProbability(zScore),
    };
}
