import { calculateExpectedTime } from '../calculateExpectedTime';
import { calculateStandardDeviation } from '../calculateStandardDeviation';
import { calculateVariance } from '../calculateVariance';
import { calculateTotalExpectedTime, calculateTotalVariance } from '../calculateTotals';
import { estimateIssueMessage, validateEstimateOrder } from '../validateEstimates';
import type {
    EstimateProjectInput,
    EstimateProjectOutput,
    TaskEstimateOutput,
    TaskInput,
} from './schemas';

/**
 * Computes the PERT result for one project task.
 *
 * @param index Zero-based position, used only to identify the task in errors.
 * @throws RangeError when this task's estimates are out of order; the message is
 *   prefixed with `Task N (name)` so a failing task in a batch is identifiable.
 */
const buildTaskResult = (task: TaskInput, index: number): TaskEstimateOutput => {
    const validation = validateEstimateOrder(
        task.optimistic,
        task.mostLikely,
        task.pessimistic,
    );

    if (!validation.valid) {
        const message = validation.issues.map(estimateIssueMessage).join(' ');
        const label = `Task ${index + 1} (${task.name ?? 'Unnamed Task'})`;
        throw new RangeError(`${label}: ${message}`);
    }

    // The shared calculators take a full NewTask (name, milestone, description),
    // but an MCP task carries only the three numbers. The unused fields stay
    // empty; nothing reads them.
    const base = {
        taskName: task.name ?? '',
        milestone: '',
        description: '',
        optimistic: task.optimistic,
        mostLikely: task.mostLikely,
        pessimistic: task.pessimistic,
    };

    const standardDeviation = calculateStandardDeviation(base);

    return {
        ...(task.name ? { name: task.name } : {}),
        expectedTime: calculateExpectedTime(base),
        standardDeviation,
        variance: calculateVariance(standardDeviation),
    };
};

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
    const tasks = input.tasks.map(buildTaskResult);

    const totalExpectedTime = calculateTotalExpectedTime(tasks);
    const totalVariance = calculateTotalVariance(tasks);
    const totalStandardDeviation = Math.sqrt(totalVariance);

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
