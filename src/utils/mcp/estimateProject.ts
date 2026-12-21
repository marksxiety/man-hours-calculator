import { buildProjectTasks } from './projectTotals.js';
import type { EstimateProjectInput, EstimateProjectOutput } from './schemas/index.js';

/**
 * Symmetric range of `multiplier` standard deviations around `center`
 * (1σ ≈ 68%, 2σ ≈ 95%, 3σ ≈ 99.7% for a normal distribution).
 */
const intervalAround = (center: number, sigma: number, multiplier: number): [number, number] => [
    center - multiplier * sigma,
    center + multiplier * sigma,
];

/**
 * PERT estimate for a whole project.
 *
 * Sums the per-task expected times and variances (standard deviations cannot be
 * added), takes the square root for the project sigma, and derives the
 * 1σ / 2σ / 3σ confidence ranges around the total expected time.
 *
 * @throws RangeError when any task's estimates are out of order.
 */
export function estimateProject(input: EstimateProjectInput): EstimateProjectOutput {
    const { tasks, totalExpectedTime, totalVariance, totalStandardDeviation } =
        buildProjectTasks(input.tasks);

    return {
        tasks,
        totalExpectedTime,
        totalVariance,
        totalStandardDeviation,
        confidenceIntervals: {
            oneSigma: intervalAround(totalExpectedTime, totalStandardDeviation, 1),
            twoSigma: intervalAround(totalExpectedTime, totalStandardDeviation, 2),
            threeSigma: intervalAround(totalExpectedTime, totalStandardDeviation, 3),
        },
    };
}