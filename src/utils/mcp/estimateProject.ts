import type { PERTTaskResult } from '@/types';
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

const toTaskResult = (task: TaskInput, index: number): PERTTaskResult => { 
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

    const base = {
        taskName: task.name ?? '',
        milestone: '',
        description: '',
        optimistic: task.optimistic,
        mostLikely: task.mostLikely,
        pessimistic: task.pessimistic,
    }

    const standardDeviation = calculateStandardDeviation(base);
    const expectedTime = calculateExpectedTime(base);
    const variance = calculateVariance(standardDeviation);

    return {
        ...base,
        expectedTime,
        standardDeviation,
        variance,
    };
}

const toOutputTask = (task: PERTTaskResult): TaskEstimateOutput => ({
    ...(task.taskName ? { name: task.taskName } : {}),
    expectedTime: task.expectedTime,
    standardDeviation: task.standardDeviation,
    variance: task.variance,
});

const intervalAround = (center: number, sigma: number, multiplier: number): [number, number] => [
    center - multiplier * sigma,
    center + multiplier * sigma,
];

export function estimateProject(input: EstimateProjectInput): EstimateProjectOutput {
    const results = input.tasks.map(toTaskResult);

    const totalExpectedTime = calculateTotalExpectedTime(results);
    const totalVariance = calculateTotalVariance(results);
    const totalStandardDeviation = Math.sqrt(totalVariance);

    return {
        tasks: results.map(toOutputTask),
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