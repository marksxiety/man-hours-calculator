import { calculateExpectedTime } from '../calculateExpectedTime.js';
import { calculateStandardDeviation } from '../calculateStandardDeviation.js';
import { calculateVariance } from '../calculateVariance.js';
import { calculateTotalExpectedTime, calculateTotalVariance } from '../calculateTotals.js';
import { estimateIssueMessage, EstimateOrderError, validateEstimateOrder } from '../validateEstimates.js';
import type { TaskEstimateOutput, TaskInput } from './schemas/index.js';

export interface ProjectTotals {
    tasks: TaskEstimateOutput[];
    totalExpectedTime: number;
    totalVariance: number;
    totalStandardDeviation: number;
}

/**
 * Computes the PERT result for one task.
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
        throw new EstimateOrderError(`${label}: ${message}`);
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
 * Computes PERT results for every task and aggregates the project totals.
 *
 * Variances are summed (standard deviations cannot be added); the project sigma
 * is the square root of the total variance.
 *
 * @throws RangeError labelled `Task N (name)` when any task's estimates are out
 *   of order.
 */
export function buildProjectTasks(tasks: TaskInput[]): ProjectTotals {
    const results = tasks.map(buildTaskResult);
    const totalExpectedTime = calculateTotalExpectedTime(results);
    const totalVariance = calculateTotalVariance(results);

    return {
        tasks: results,
        totalExpectedTime,
        totalVariance,
        totalStandardDeviation: Math.sqrt(totalVariance),
    };
}
