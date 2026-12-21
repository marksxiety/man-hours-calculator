import type { NewTask } from '../types/index.js';
import { PERT_SIGMA_DIVISOR } from './constants.js';

export const calculateStandardDeviation = (task: NewTask): number => {
  const { optimistic, pessimistic } = task;
  const o = optimistic ?? 0;
  const p = pessimistic ?? 0;
  return (p - o) / PERT_SIGMA_DIVISOR;
};