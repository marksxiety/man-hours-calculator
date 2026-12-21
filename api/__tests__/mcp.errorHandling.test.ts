// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

const mockState = vi.hoisted(() => ({
    estimateTask: null as null | ((input: unknown) => unknown),
}));

vi.mock('../../src/utils/mcp', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../src/utils/mcp')>();
    return {
        ...actual,
        estimateTask: (input: unknown) => mockState.estimateTask
            ? mockState.estimateTask(input)
            : actual.estimateTask(input as Parameters<typeof actual.estimateTask>[0]),
    };
});

import mcp from '../mcp';
import { callTool } from './mcpRequest';

describe('api/mcp unexpected tool errors', () => {
    afterEach(() => {
        mockState.estimateTask = null;
        vi.restoreAllMocks();
    });

    it('logs unexpected Errors and returns a safe generic tool error', async () => {
        const internalError = new TypeError('secret internals');
        mockState.estimateTask = () => {
            throw internalError;
        };
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const { result, response } = await callTool(mcp.fetch, 'estimate_task', {
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
        });

        expect(response.status).toBe(200);
        expect(result.isError).toBe(true);
        expect(result.structuredContent).toBeUndefined();
        expect(result.content).toEqual([{
            type: 'text',
            text: 'Internal error while processing the request.',
        }]);
        expect(JSON.stringify(result)).not.toContain('secret internals');
        expect(errorLog).toHaveBeenCalledOnce();
        expect(errorLog).toHaveBeenCalledWith('[mcp] tool call failed:', 'estimate_task', internalError);
    });

    it('handles non-Error throws without exposing them or mislabeling them', async () => {
        mockState.estimateTask = () => {
            throw 'unexpected string';
        };
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const { result } = await callTool(mcp.fetch, 'estimate_task', {
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
        });

        expect(result.isError).toBe(true);
        expect((result.content as Array<{ text: string }>)[0]?.text)
            .toBe('Internal error while processing the request.');
        expect(JSON.stringify(result)).not.toContain('unexpected string');
        expect(JSON.stringify(result)).not.toContain('Invalid estimates.');
        expect(errorLog).toHaveBeenCalledWith('[mcp] tool call failed:', 'estimate_task', 'unexpected string');
    });

    it('does not expose unexpected RangeErrors as estimate validation messages', async () => {
        const internalError = new RangeError('internal range detail');
        mockState.estimateTask = () => {
            throw internalError;
        };
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const { result } = await callTool(mcp.fetch, 'estimate_task', {
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
        });

        expect(result.isError).toBe(true);
        expect((result.content as Array<{ text: string }>)[0]?.text)
            .toBe('Internal error while processing the request.');
        expect(JSON.stringify(result)).not.toContain('internal range detail');
        expect(errorLog).toHaveBeenCalledWith('[mcp] tool call failed:', 'estimate_task', internalError);
    });

    it('handles serialization failures as internal errors', async () => {
        const invalidResult = { expectedTime: 1n } as unknown as ReturnType<
            typeof import('../../src/utils/mcp').estimateTask
        >;
        mockState.estimateTask = () => invalidResult;
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const { result } = await callTool(mcp.fetch, 'estimate_task', {
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
        });

        expect(result.isError).toBe(true);
        expect((result.content as Array<{ text: string }>)[0]?.text)
            .toBe('Internal error while processing the request.');
        expect((errorLog.mock.calls[0]?.[2] as Error).message).toContain('BigInt');
        expect(errorLog).toHaveBeenCalledOnce();
    });

    it('logs output contract regressions and returns a safe tool error', async () => {
        mockState.estimateTask = () => ({
            expectedTime: 'not a number',
            standardDeviation: 1,
            variance: 1,
        });
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const { result } = await callTool(mcp.fetch, 'estimate_task', {
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
        });

        expect(result.isError).toBe(true);
        expect(result.structuredContent).toBeUndefined();
        expect(result.content).toEqual([{
            type: 'text',
            text: 'Internal error while processing the request.',
        }]);
        expect(JSON.stringify(result)).not.toContain('not a number');
        expect(JSON.stringify(result)).not.toContain('Output validation error');
        expect(errorLog).toHaveBeenCalledOnce();
        expect(errorLog.mock.calls[0]?.[1]).toBe('estimate_task');
        expect((errorLog.mock.calls[0]?.[2] as Error).message)
            .toContain('Tool output validation failed for estimate_task');
    });
});
