import { describe, it, expect } from 'vitest'
import {
  estimateProject,
  estimateProjectInputSchema,
  estimateProjectOutputSchema,
} from '../../mcp'

const validTasks = [
  { name: 'API integration', optimistic: 2, mostLikely: 5, pessimistic: 14 },
  { name: 'UI polish', optimistic: 3, mostLikely: 3, pessimistic: 9 },
]

const getThrownError = (fn: () => unknown): unknown => {
  try {
    fn()
  } catch (error) {
    return error
  }
  throw new Error('Expected function to throw')
}

describe('estimateProjectInputSchema', () => {
  it('accepts a list of tasks with optional names', () => {
    const result = estimateProjectInputSchema.safeParse({
      tasks: [
        { name: 'Named task', optimistic: 1, mostLikely: 2, pessimistic: 3 },
        { optimistic: 1, mostLikely: 2, pessimistic: 3 },
      ],
    })

    expect(result.success).toBe(true)
  })

  it('rejects an empty task list', () => {
    const result = estimateProjectInputSchema.safeParse({ tasks: [] })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'too_small',
        path: ['tasks'],
        message: 'At least one task is required.',
      })
    }
  })

  it('rejects a negative task estimate', () => {
    const result = estimateProjectInputSchema.safeParse({
      tasks: [{ optimistic: -1, mostLikely: 2, pessimistic: 3 }],
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        path: ['tasks', 0, 'optimistic'],
        message: 'Optimistic estimate must be a non-negative number.',
      })
    }
  })
})

describe('estimateProject', () => {
  it('calculates per-task estimates, totals, and confidence intervals', () => {
    const result = estimateProject({ tasks: validTasks })
    const totalStandardDeviation = Math.sqrt(5)

    expect(result.tasks).toEqual([
      { name: 'API integration', expectedTime: 6, standardDeviation: 2, variance: 4 },
      { name: 'UI polish', expectedTime: 4, standardDeviation: 1, variance: 1 },
    ])
    expect(result.totalExpectedTime).toBe(10)
    expect(result.totalVariance).toBe(5)
    expect(result.totalStandardDeviation).toBeCloseTo(totalStandardDeviation, 10)
    expect(result.confidenceIntervals.oneSigma).toEqual([
      10 - totalStandardDeviation,
      10 + totalStandardDeviation,
    ])
    expect(result.confidenceIntervals.twoSigma).toEqual([
      10 - 2 * totalStandardDeviation,
      10 + 2 * totalStandardDeviation,
    ])
    expect(result.confidenceIntervals.threeSigma).toEqual([
      10 - 3 * totalStandardDeviation,
      10 + 3 * totalStandardDeviation,
    ])
  })

  it('returns only the documented per-task fields and omits an absent name', () => {
    const result = estimateProject({
      tasks: [{ optimistic: 1, mostLikely: 2, pessimistic: 3 }],
    })

    expect(Object.keys(result.tasks[0]).sort()).toEqual([
      'expectedTime',
      'standardDeviation',
      'variance',
    ])
  })

  it('accepts its own output with estimateProjectOutputSchema', () => {
    const result = estimateProject({ tasks: validTasks })

    expect(estimateProjectOutputSchema.safeParse(result).success).toBe(true)
  })

  it('throws a RangeError labelled with the task index and name', () => {
    const error = getThrownError(() =>
      estimateProject({
        tasks: [
          validTasks[0],
          { name: 'Broken task', optimistic: 5, mostLikely: 3, pessimistic: 8 },
        ],
      }),
    )

    expect(error).toBeInstanceOf(RangeError)
    expect((error as Error).message).toBe(
      'Task 2 (Broken task): Optimistic (O) must be less than or equal to Most Likely (M).',
    )
  })

  it('labels an unnamed invalid task as Unnamed Task', () => {
    const error = getThrownError(() =>
      estimateProject({
        tasks: [{ optimistic: 1, mostLikely: 8, pessimistic: 5 }],
      }),
    )

    expect(error).toBeInstanceOf(RangeError)
    expect((error as Error).message).toBe(
      'Task 1 (Unnamed Task): Most Likely (M) must be less than or equal to Pessimistic (P).',
    )
  })
})

describe('estimateProjectOutputSchema', () => {
  it('rejects non-finite totals', () => {
    const result = estimateProject({ tasks: validTasks })

    expect(
      estimateProjectOutputSchema.safeParse({
        ...result,
        totalVariance: Infinity,
      }).success,
    ).toBe(false)
  })
})
