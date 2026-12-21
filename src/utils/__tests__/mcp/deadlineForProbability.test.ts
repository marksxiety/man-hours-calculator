import { describe, it, expect } from 'vitest'
import {
  deadlineForProbability,
  deadlineForProbabilityInputSchema,
  deadlineForProbabilityOutputSchema,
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

describe('deadlineForProbabilityInputSchema', () => {
  it('accepts tasks and a target probability between 0 and 1', () => {
    const result = deadlineForProbabilityInputSchema.safeParse({
      tasks: validTasks,
      targetProbability: 0.9,
    })

    expect(result.success).toBe(true)
  })

  it('rejects a target probability of 0', () => {
    const result = deadlineForProbabilityInputSchema.safeParse({
      tasks: validTasks,
      targetProbability: 0,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'too_small',
        path: ['targetProbability'],
        message: 'Target probability must be greater than 0.',
      })
    }
  })

  it('rejects a target probability of 1', () => {
    const result = deadlineForProbabilityInputSchema.safeParse({
      tasks: validTasks,
      targetProbability: 1,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'too_big',
        path: ['targetProbability'],
        message: 'Target probability must be less than 1.',
      })
    }
  })

  it('rejects a negative target probability', () => {
    const result = deadlineForProbabilityInputSchema.safeParse({
      tasks: validTasks,
      targetProbability: -0.2,
    })

    expect(result.success).toBe(false)
  })

  it('rejects a target probability above 1', () => {
    const result = deadlineForProbabilityInputSchema.safeParse({
      tasks: validTasks,
      targetProbability: 1.2,
    })

    expect(result.success).toBe(false)
  })

  it('rejects a non-numeric target probability', () => {
    const result = deadlineForProbabilityInputSchema.safeParse({
      tasks: validTasks,
      targetProbability: '0.9',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'invalid_type',
        path: ['targetProbability'],
      })
    }
  })

  it('rejects an empty task list', () => {
    const result = deadlineForProbabilityInputSchema.safeParse({
      tasks: [],
      targetProbability: 0.9,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'too_small',
        path: ['tasks'],
        message: 'At least one task is required.',
      })
    }
  })
})

describe('deadlineForProbability', () => {
  it('calculates the required time for a 90% target probability', () => {
    const result = deadlineForProbability({ tasks: validTasks, targetProbability: 0.9 })

    expect(result.totalExpectedTime).toBe(10)
    expect(result.totalStandardDeviation).toBeCloseTo(Math.sqrt(5), 10)
    expect(result.zRequired).toBeCloseTo(1.281551565545, 8)
    expect(result.requiredTime).toBeCloseTo(12.865636, 5)
  })

  it('calculates the required time for a 95% target probability', () => {
    const result = deadlineForProbability({ tasks: validTasks, targetProbability: 0.95 })

    expect(result.zRequired).toBeCloseTo(1.644853626951, 8)
    expect(result.requiredTime).toBeCloseTo(13.678005, 5)
  })

  it('returns the expected time at a 50% target probability', () => {
    const result = deadlineForProbability({ tasks: validTasks, targetProbability: 0.5 })

    expect(result.zRequired).toBe(0)
    expect(result.requiredTime).toBe(10)
  })

  it('returns only the documented fields', () => {
    const result = deadlineForProbability({ tasks: validTasks, targetProbability: 0.9 })

    expect(Object.keys(result).sort()).toEqual([
      'requiredTime',
      'totalExpectedTime',
      'totalStandardDeviation',
      'zRequired',
    ])
  })

  it('returns the exact duration when the project has zero variance', () => {
    const result = deadlineForProbability({
      tasks: [{ optimistic: 5, mostLikely: 5, pessimistic: 5 }],
      targetProbability: 0.9,
    })

    expect(result.totalExpectedTime).toBe(5)
    expect(result.totalStandardDeviation).toBe(0)
    expect(result.requiredTime).toBe(5)
  })

  it('allows a required time below the expected time for a low target probability', () => {
    const result = deadlineForProbability({ tasks: validTasks, targetProbability: 0.1 })

    expect(result.zRequired).toBeCloseTo(-1.281551565545, 8)
    expect(result.requiredTime).toBeLessThan(result.totalExpectedTime)
  })

  it('throws a RangeError labelled with the task index and name', () => {
    const error = getThrownError(() =>
      deadlineForProbability({
        tasks: [
          validTasks[0],
          { name: 'Broken task', optimistic: 5, mostLikely: 3, pessimistic: 8 },
        ],
        targetProbability: 0.9,
      }),
    )

    expect(error).toBeInstanceOf(RangeError)
    expect((error as Error).message).toBe(
      'Task 2 (Broken task): Optimistic (O) must be less than or equal to Most Likely (M).',
    )
  })
})

describe('deadlineForProbabilityOutputSchema', () => {
  it('accepts the result of deadlineForProbability', () => {
    const result = deadlineForProbability({ tasks: validTasks, targetProbability: 0.9 })

    expect(deadlineForProbabilityOutputSchema.safeParse(result).success).toBe(true)
  })

  it('rejects a non-finite required time', () => {
    const result = deadlineForProbability({ tasks: validTasks, targetProbability: 0.9 })

    expect(
      deadlineForProbabilityOutputSchema.safeParse({
        ...result,
        requiredTime: Infinity,
      }).success,
    ).toBe(false)
  })
})
