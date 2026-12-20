// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import mcp from '../mcp';
import {
    deadlineForProbability,
    estimateProject,
    estimateTask,
    getPertGuide,
    onTimeProbability,
} from '../../src/utils/mcp';
import { callTool, readMcpResponse, rpc } from './mcpRequest';

const task = { optimistic: 2, mostLikely: 5, pessimistic: 14 };
const tasks = [
    { name: 'API integration', ...task },
    { name: 'UI polish', optimistic: 3, mostLikely: 3, pessimistic: 9 },
];

describe('api/mcp handler contract', () => {
    it('registers the documented tool names and metadata', async () => {
        const { response, payload } = await rpc(mcp.fetch, 'tools/list');
        const result = payload.result as { tools: Array<Record<string, unknown>> };

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toContain('text/event-stream');
        expect(result.tools.map((tool) => tool.name)).toEqual([
            'estimate_task',
            'estimate_project',
            'on_time_probability',
            'deadline_for_probability',
            'get_pert_guide',
        ]);
        expect(result.tools.map((tool) => tool.name))
            .toEqual(getPertGuide().tools.map((tool) => tool.name));
        for (const toolDefinition of result.tools) {
            expect(toolDefinition.description).toEqual(expect.any(String));
            expect((toolDefinition.description as string).length).toBeGreaterThan(0);
            expect(toolDefinition.inputSchema).toEqual(expect.objectContaining({ type: 'object' }));
            expect(toolDefinition.outputSchema).toEqual(expect.objectContaining({ type: 'object' }));
        }
    });

    it.each([
        ['estimate_task', task, () => estimateTask(task)],
        ['estimate_project', { tasks }, () => estimateProject({ tasks })],
        ['on_time_probability', { tasks, desiredTime: 12 }, () => onTimeProbability({ tasks, desiredTime: 12 })],
        ['deadline_for_probability', { tasks, targetProbability: 0.9 }, () => deadlineForProbability({ tasks, targetProbability: 0.9 })],
        ['get_pert_guide', {}, () => getPertGuide()],
    ])('dispatches %s and returns the MCP result shape', async (name, args, expected) => {
        const { response, result } = await callTool(mcp.fetch, name, args);
        const expectedResult = expected();

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toContain('text/event-stream');
        expect(result.structuredContent).toEqual(expectedResult);
        expect(result.content).toEqual([{
            type: 'text',
            text: JSON.stringify(expectedResult),
        }]);
        expect(result.isError).toBeUndefined();
    });

    it('returns a domain validation failure as a tool error without logging it', async () => {
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        try {
            const { result } = await callTool(mcp.fetch, 'estimate_task', {
                optimistic: 5,
                mostLikely: 3,
                pessimistic: 14,
            });

            expect(result.isError).toBe(true);
            expect(result.structuredContent).toBeUndefined();
            expect(result.content).toEqual([{
                type: 'text',
                text: 'Optimistic (O) must be less than or equal to Most Likely (M).',
            }]);
            expect(errorLog).not.toHaveBeenCalled();
        } finally {
            errorLog.mockRestore();
        }
    });

    it('returns SDK input validation failures as tool errors', async () => {
        const { result } = await callTool(mcp.fetch, 'estimate_task', {
            optimistic: 2,
            mostLikely: 5,
        });

        expect(result.isError).toBe(true);
        expect(result.structuredContent).toBeUndefined();
        expect(result.content).toEqual([
            expect.objectContaining({
                type: 'text',
                text: expect.stringContaining('Input validation error'),
            }),
        ]);
        expect((result.content as Array<{ text: string }>)[0]?.text).toContain('pessimistic');
    });

    it('returns protocol errors for unknown tools', async () => {
        const { response, payload } = await rpc(mcp.fetch, 'tools/call', {
            name: 'not_a_tool',
            arguments: {},
        });

        expect(response.status).toBe(200);
        expect(payload.error).toEqual(expect.objectContaining({
            code: -32602,
            message: 'Tool not_a_tool not found',
        }));
        expect(payload.result).toBeUndefined();
    });

    it('parses JSON error responses as well as SSE tool responses', async () => {
        const response = await mcp.fetch(new Request('http://localhost/api/mcp', {
            method: 'GET',
        }));

        expect(response.status).toBe(405);
        await expect(readMcpResponse(response)).resolves.toEqual(expect.objectContaining({
            error: expect.objectContaining({ code: -32000 }),
        }));
    });
});
