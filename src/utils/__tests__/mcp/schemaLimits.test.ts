import { describe, expect, it } from 'vitest';
import {
    deadlineForProbabilityInputSchema,
    estimateProjectInputSchema,
    estimateTaskInputSchema,
    onTimeProbabilityInputSchema,
    taskInputSchema,
} from '../../mcp';
import { MAX_ESTIMATE, MAX_TASKS, MAX_TASK_NAME_LENGTH } from '../../mcp';

const maximumTask = {
    optimistic: MAX_ESTIMATE,
    mostLikely: MAX_ESTIMATE,
    pessimistic: MAX_ESTIMATE,
};

describe('MCP request limits', () => {
    it('accepts finite estimates at the documented maximum', () => {
        expect(estimateTaskInputSchema.safeParse(maximumTask).success).toBe(true);
        expect(taskInputSchema.safeParse(maximumTask).success).toBe(true);
    });

    it('rejects estimates beyond the documented maximum', () => {
        const result = estimateTaskInputSchema.safeParse({
            ...maximumTask,
            pessimistic: MAX_ESTIMATE + 1,
        });

        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues[0]?.message).toContain('must not exceed');
        }
    });

    it('allows at most the configured number of project tasks in each tool schema', () => {
        const allowedTasks = Array.from({ length: MAX_TASKS }, () => ({
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
        }));
        const tooManyTasks = [...allowedTasks, allowedTasks[0]];

        expect(estimateProjectInputSchema.safeParse({ tasks: allowedTasks }).success).toBe(true);
        expect(onTimeProbabilityInputSchema.safeParse({
            tasks: allowedTasks,
            desiredTime: MAX_ESTIMATE,
        }).success).toBe(true);
        expect(deadlineForProbabilityInputSchema.safeParse({
            tasks: allowedTasks,
            targetProbability: 0.9,
        }).success).toBe(true);

        for (const result of [
            estimateProjectInputSchema.safeParse({ tasks: tooManyTasks }),
            onTimeProbabilityInputSchema.safeParse({ tasks: tooManyTasks, desiredTime: 1 }),
            deadlineForProbabilityInputSchema.safeParse({ tasks: tooManyTasks, targetProbability: 0.9 }),
        ]) {
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0]?.message).toBe(`At most ${MAX_TASKS} tasks are allowed.`);
            }
        }
    });

    it('accepts task names at the limit and rejects longer names', () => {
        expect(taskInputSchema.safeParse({
            ...maximumTask,
            name: 'x'.repeat(MAX_TASK_NAME_LENGTH),
        }).success).toBe(true);

        const result = taskInputSchema.safeParse({
            ...maximumTask,
            name: 'x'.repeat(MAX_TASK_NAME_LENGTH + 1),
        });
        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues[0]?.message).toBe(
                `Task name must be at most ${MAX_TASK_NAME_LENGTH} characters.`,
            );
        }
    });

    it('rejects desired times beyond the estimate limit', () => {
        const result = onTimeProbabilityInputSchema.safeParse({
            tasks: [maximumTask],
            desiredTime: MAX_ESTIMATE + 1,
        });
        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues[0]?.message).toContain('Desired time must not exceed');
        }
    });
});
