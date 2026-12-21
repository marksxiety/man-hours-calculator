import { z } from 'zod';

/** Input/output contract for the `get_pert_guide` MCP tool. */
export const getPertGuideInputSchema = z.object({});

const exampleTaskInputSchema = z.object({
    name: z.string().optional(),
    optimistic: z.number().finite(),
    mostLikely: z.number().finite(),
    pessimistic: z.number().finite(),
});

const exampleTaskOutputSchema = z.object({
    name: z.string().optional(),
    expectedTime: z.number().finite(),
    standardDeviation: z.number().finite(),
    variance: z.number().finite(),
});

const rangeSchema = z.tuple([z.number().finite(), z.number().finite()]);

export const getPertGuideOutputSchema = z.object({
    overview: z.string(),
    inputs: z.object({
        optimistic: z.string(),
        mostLikely: z.string(),
        pessimistic: z.string(),
        validation: z.string(),
        units: z.string(),
    }),
    formulas: z.object({
        expectedTime: z.string(),
        standardDeviation: z.string(),
        variance: z.string(),
        projectExpectedTime: z.string(),
        projectStandardDeviation: z.string(),
        zScore: z.string(),
        probability: z.string(),
        requiredTime: z.string(),
    }),
    tools: z.array(z.object({
        name: z.string(),
        useWhen: z.string(),
    })),
    assumptions: z.array(z.string()),
    example: z.object({
        tasks: z.array(exampleTaskInputSchema),
        estimateTask: z.object({
            input: z.object({
                optimistic: z.number().finite(),
                mostLikely: z.number().finite(),
                pessimistic: z.number().finite(),
            }),
            output: z.object({
                expectedTime: z.number().finite(),
                standardDeviation: z.number().finite(),
                variance: z.number().finite(),
            }),
        }),
        estimateProject: z.object({
            input: z.object({ tasks: z.array(exampleTaskInputSchema) }),
            output: z.object({
                tasks: z.array(exampleTaskOutputSchema),
                totalExpectedTime: z.number().finite(),
                totalVariance: z.number().finite(),
                totalStandardDeviation: z.number().finite(),
                confidenceIntervals: z.object({
                    oneSigma: rangeSchema,
                    twoSigma: rangeSchema,
                    threeSigma: rangeSchema,
                }),
            }),
        }),
        onTimeProbability: z.object({
            input: z.object({
                tasks: z.array(exampleTaskInputSchema),
                desiredTime: z.number().finite(),
            }),
            output: z.object({
                totalExpectedTime: z.number().finite(),
                totalVariance: z.number().finite(),
                zScore: z.number().finite(),
                probability: z.number().min(0).max(1),
            }),
        }),
        deadlineForProbability: z.object({
            input: z.object({
                tasks: z.array(exampleTaskInputSchema),
                targetProbability: z.number().finite(),
            }),
            output: z.object({
                totalExpectedTime: z.number().finite(),
                totalStandardDeviation: z.number().finite(),
                zRequired: z.number().finite(),
                requiredTime: z.number().finite(),
            }),
        }),
    }),
});

export type GetPertGuideInput = z.infer<typeof getPertGuideInputSchema>;
export type GetPertGuideOutput = z.infer<typeof getPertGuideOutputSchema>;
