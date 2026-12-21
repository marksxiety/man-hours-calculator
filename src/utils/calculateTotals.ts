import type { PERTTaskResult } from '../types/index.js';

// Only these two fields are ever read, so callers don't need a full task.
type TotalInput = Pick<PERTTaskResult, 'expectedTime' | 'variance'>;

export const calculateTotalVariance = (tasks: TotalInput[]): number => {
    const total = tasks.reduce((sum, task) => sum + (task.variance || 0), 0);
    return total;
};

export const calculateTotalExpectedTime = (tasks: TotalInput[]): number => {
    const total = tasks.reduce((sum, task) => sum + (task.expectedTime || 0), 0);
    return total;
};