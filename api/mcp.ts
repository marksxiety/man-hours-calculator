import { createMcpHandler } from 'mcp-handler';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import {
    estimateTask,
    estimateTaskInputSchema,
    estimateTaskOutputSchema,
    type EstimateTaskInput,
} from '../src/utils/mcp/estimateTask';

const handler = createMcpHandler((server) => {
    server.registerTool(
        'estimate_task',
        {
            description:
                'Calculate expected time, standard deviation, and variance for one task. Requires optimistic <= mostLikely <= pessimistic.',
            inputSchema: estimateTaskInputSchema,
            outputSchema: estimateTaskOutputSchema,
        },
        (input: EstimateTaskInput): CallToolResult => {
            try {
                const result = estimateTask(input);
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
        },
    );
});

export default { fetch: handler };