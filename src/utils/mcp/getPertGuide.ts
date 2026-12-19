import type { GetPertGuideOutput } from './schemas';

const EXAMPLE_TASKS = [
    { name: 'API integration', optimistic: 2, mostLikely: 5, pessimistic: 14 },
    { name: 'UI polish', optimistic: 3, mostLikely: 3, pessimistic: 9 },
];

/**
 * Static PERT reference for MCP clients. Every value matches the behaviour of
 * the implemented tools; nothing here is calculated at call time.
 */
export const PERT_GUIDE: GetPertGuideOutput = {
    overview:
        'PERT (Program Evaluation and Review Technique) replaces a single-point duration estimate with three estimates per task: optimistic (O), most likely (M) and pessimistic (P). The server derives each task\'s expected time, standard deviation and variance, then combines them for project totals, confidence ranges, on-time probability and required deadlines. It only does the math; it never invents estimates.',
    inputs: {
        optimistic:
            'O — best-case duration: no blockers, no surprises. Must be a finite number >= 0.',
        mostLikely:
            'M — most realistic duration under normal conditions. Must be a finite number >= 0.',
        pessimistic:
            'P — worst-case duration: unexpected bugs, hidden dependencies. Must be a finite number >= 0.',
        validation:
            'Every task must satisfy optimistic <= mostLikely <= pessimistic. Project-level tools require at least one task. Task `name` is an optional label for project-level tools; `estimate_task` takes only O, M and P.',
        units:
            'All durations use one consistent time unit (hours, days, ...). The server does not convert units.',
    },
    formulas: {
        expectedTime: 'expectedTime = (O + 4M + P) / 6',
        standardDeviation: 'standardDeviation = (P - O) / 6',
        variance: 'variance = standardDeviation²',
        projectExpectedTime: 'totalExpectedTime = sum of each task\'s expectedTime',
        projectStandardDeviation:
            'totalStandardDeviation = √(sum of each task\'s variance); variances are added, standard deviations are not',
        zScore:
            'zScore = (desiredTime - totalExpectedTime) / totalStandardDeviation. If total variance is 0 there is no uncertainty: on_time_probability returns zScore null and probability 1 or 0 instead.',
        probability:
            'probability = normal CDF of zScore, Φ(z), using the server\'s polynomial approximation',
        requiredTime:
            'zRequired = inverse normal CDF of targetProbability; requiredTime = totalExpectedTime + zRequired × totalStandardDeviation',
    },
    tools: [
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
    ],
    assumptions: [
        'Tasks are summed as sequential; if tasks actually run in parallel, the summed total overestimates the duration.',
        'Project variance is the sum of task variances, which treats tasks as independent.',
        'Probabilities use a normal approximation, which is less accurate for projects with only a few tasks.',
        'With zero total variance (every task has O = P) there is no uncertainty: on_time_probability returns zScore null and probability 1 or 0; deadline_for_probability returns the exact expected time.',
        'Results are only as good as the estimates; the tools never invent values.',
    ],
    example: {
        tasks: EXAMPLE_TASKS,
        estimateTask: {
            input: { optimistic: 2, mostLikely: 5, pessimistic: 14 },
            output: { expectedTime: 6, standardDeviation: 2, variance: 4 },
        },
        estimateProject: {
            input: { tasks: EXAMPLE_TASKS },
            output: {
                tasks: [
                    { name: 'API integration', expectedTime: 6, standardDeviation: 2, variance: 4 },
                    { name: 'UI polish', expectedTime: 4, standardDeviation: 1, variance: 1 },
                ],
                totalExpectedTime: 10,
                totalVariance: 5,
                totalStandardDeviation: 2.23606797749979,
                confidenceIntervals: {
                    oneSigma: [7.76393202250021, 12.23606797749979],
                    twoSigma: [5.52786404500042, 14.47213595499958],
                    threeSigma: [3.2917960675006306, 16.70820393249937],
                },
            },
        },
        onTimeProbability: {
            input: { tasks: EXAMPLE_TASKS, desiredTime: 12 },
            output: {
                totalExpectedTime: 10,
                totalVariance: 5,
                zScore: 0.8944271909999159,
                probability: 0.8144533511710464,
            },
        },
        deadlineForProbability: {
            input: { tasks: EXAMPLE_TASKS, targetProbability: 0.9 },
            output: {
                totalExpectedTime: 10,
                totalStandardDeviation: 2.23606797749979,
                zRequired: 1.2815515641401563,
                requiredTime: 12.865636414088572,
            },
        },
    },
};

/** Returns the static PERT reference guide. Does no calculation. */
export function getPertGuide(): GetPertGuideOutput {
    return PERT_GUIDE;
}
