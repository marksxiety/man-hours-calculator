import { createMcpHandler } from 'mcp-handler';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import {
    estimateTask,
    estimateTaskInputSchema,
    estimateTaskOutputSchema,
    estimateProject,
    estimateProjectInputSchema,
    estimateProjectOutputSchema,
    onTimeProbability,
    onTimeProbabilityInputSchema,
    onTimeProbabilityOutputSchema,
    deadlineForProbability,
    deadlineForProbabilityInputSchema,
    deadlineForProbabilityOutputSchema,
    getPertGuide,
    getPertGuideInputSchema,
    getPertGuideOutputSchema,
    type EstimateTaskInput,
    type EstimateProjectInput,
    type OnTimeProbabilityInput,
    type DeadlineForProbabilityInput,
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

    server.registerTool(
        'on_time_probability',
        {
            description:
                'Probability of finishing the whole project within a target time, using the normal approximation. Every task must satisfy optimistic <= mostLikely <= pessimistic.',
            inputSchema: onTimeProbabilityInputSchema,
            outputSchema: onTimeProbabilityOutputSchema,
        },
        (input: OnTimeProbabilityInput): CallToolResult =>
            toToolResult(() => onTimeProbability(input)),
    );

    server.registerTool(
        'deadline_for_probability',
        {
            description:
                'Given project task estimates (O, M, P) and a target probability, returns the total project duration needed to finish on time with that probability, using the PERT normal approximation. Inverse of on_time_probability. The approximation is less accurate for projects with only a few tasks.',
            inputSchema: deadlineForProbabilityInputSchema,
            outputSchema: deadlineForProbabilityOutputSchema,
        },
        (input: DeadlineForProbabilityInput): CallToolResult =>
            toToolResult(() => deadlineForProbability(input)),
    );

    server.registerTool(
        'get_pert_guide',
        {
            description:
                'Returns a reference guide to PERT three-point estimation as implemented by this server: formulas, assumptions, and which tool to call for which question. Call this first if unsure how to use the other tools.',
            inputSchema: getPertGuideInputSchema,
            outputSchema: getPertGuideOutputSchema,
        },
        (): CallToolResult => toToolResult(() => getPertGuide()),
    );
});

export default { fetch: handler };