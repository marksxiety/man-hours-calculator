import { createMcpHandler } from 'mcp-handler';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import {
    estimateTask,
    estimateTaskInputSchema,
    estimateTaskOutputSchema,
    estimateProject,
    estimateProjectInputSchema,
    estimateProjectOutputSchema,
    type EstimateTaskInput,
    type EstimateProjectInput,
} from '../src/utils/mcp';

const toToolResult = <T extends Record<string, unknown>>(
    compute: () => T,
): CallToolResult => {
    try {
        const result = compute();
        return {
            structuredContent: result,
            content: [{ type: 'text', text: JSON.stringify(result) }],
        };
    } catch (error) {
        return {
            isError: true,
            content: [{
                type: 'text',
                text: error instanceof Error ? error.message : 'Invalid estimates.',
            }],
        };
    }
};

const handler = createMcpHandler((server) => {
    server.registerTool(
        'estimate_task',
        {
            description:
                'Calculate expected time, standard deviation, and variance for one task. Requires optimistic <= mostLikely <= pessimistic.',
            inputSchema: estimateTaskInputSchema,
            outputSchema: estimateTaskOutputSchema,
        },
        (input: EstimateTaskInput): CallToolResult =>
            toToolResult(() => estimateTask(input)),
    );

    server.registerTool(
        'estimate_project',
        {
            description:
                'Calculate expected time, standard deviation and variance per task, plus project totals and 1-sigma/2-sigma/3-sigma confidence ranges. Every task must satisfy optimistic <= mostLikely <= pessimistic.',
            inputSchema: estimateProjectInputSchema,
            outputSchema: estimateProjectOutputSchema,
        },
        (input: EstimateProjectInput): CallToolResult =>
            toToolResult(() => estimateProject(input)),
    );
});

export default { fetch: handler };