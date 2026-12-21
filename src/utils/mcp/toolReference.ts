export interface PertToolReference {
    name: string;
    useWhen: string;
}

/** Tool names and guidance shared by the MCP guide tool and the in-app reference. */
export const PERT_TOOLS = [
    {
        name: 'estimate_task',
        useWhen:
            'One task\'s expected time, standard deviation and variance from O, M and P. Use when there is a single task.',
    },
    {
        name: 'estimate_project',
        useWhen:
            'Per-task results for a list of tasks plus project totals and 1σ/2σ/3σ confidence ranges. Use to summarise a project\'s PERT results.',
    },
    {
        name: 'on_time_probability',
        useWhen:
            'Chance the whole project finishes within a desiredTime. Use when the deadline is known and the probability is wanted.',
    },
    {
        name: 'deadline_for_probability',
        useWhen:
            'Total project duration needed to reach a targetProbability. Use when the desired chance is known and the deadline is wanted.',
    },
    {
        name: 'get_pert_guide',
        useWhen:
            'This static reference. Use first when unsure which tool to call or how the math works.',
    },
] as const satisfies readonly PertToolReference[];
