import { describe, it, expect } from 'vitest'
import {
  onTimeProbability,
  onTimeProbabilityInputSchema,
  onTimeProbabilityOutputSchema,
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

describe('onTimeProbabilityInputSchema', () => {
  it('accepts tasks and a non-negative desired time', () => {
    const result = onTimeProbabilityInputSchema.safeParse({
      tasks: validTasks,
      desiredTime: 12,
    })

    expect(result.success).toBe(true)
  })

  it('rejects a negative desired time', () => {
    const result = onTimeProbabilityInputSchema.safeParse({
      tasks: validTasks,
      desiredTime: -1,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'too_small',
        path: ['desiredTime'],
        message: 'Desired time must be a non-negative number.',
      })
    }
  })

  it('rejects a missing desired time', () => {
    const result = onTimeProbabilityInputSchema.safeParse({ tasks: validTasks })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'invalid_type',
        path: ['desiredTime'],
      })
    }
  })

  it('rejects a non-numeric desired time', () => {
    const result = onTimeProbabilityInputSchema.safeParse({
      tasks: validTasks,
      desiredTime: '12',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: 'invalid_type',
        path: ['desiredTime'],
      })
    }
  })

  it('rejects an empty task list', () => {
    const result = onTimeProbabilityInputSchema.safeParse({ tasks: [], desiredTime: 12 })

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

describe('onTimeProbability', () => {
  it('computes the probability for a deadline above the expected time', () => {
    const result = onTimeProbability({ tasks: validTasks, desiredTime: 12 })

    expect(result.totalExpectedTime).toBe(10)
    expect(result.totalVariance).toBe(5)
    expect(result.zScore).toBeCloseTo(2 / Math.sqrt(5), 10)
    expect(result.probability).toBeCloseTo(0.8144533511710464, 10)
  })

  it('returns a probability of about 0.5 at the expected time', () => {
    const result = onTimeProbability({ tasks: validTasks, desiredTime: 10 })

    expect(result.zScore).toBe(0)
    expect(result.probability).toBeCloseTo(0.5, 6)
  })

  it('handles a deadline below the expected time', () => {
    const result = onTimeProbability({ tasks: validTasks, desiredTime: 8 })

    expect(result.zScore).toBeCloseTo(-2 / Math.sqrt(5), 10)
    expect(result.probability).toBeCloseTo(0.18554664882895355, 10)
  })

  it('returns only the documented fields in the normal case', () => {
    const result = onTimeProbability({ tasks: validTasks, desiredTime: 12 })

    expect(Object.keys(result).sort()).toEqual([
      'probability',
      'totalExpectedTime',
      'totalVariance',
      'zScore',
    ])
  })

  it('is certain when there is no uncertainty and the deadline is met', () => {
    const result = onTimeProbability({
      tasks: [{ optimistic: 5, mostLikely: 5, pessimistic: 5 }],
      desiredTime: 5,
    })

    expect(result.totalExpectedTime).toBe(5)
    expect(result.totalVariance).toBe(0)
    expect(result.zScore).toBeNull()
    expect(result.probability).toBe(1)
    expect(typeof result.note).toBe('string')
  })

  it('is impossible when there is no uncertainty and the deadline is missed', () => {
    const result = onTimeProbability({
      tasks: [{ optimistic: 5, mostLikely: 5, pessimistic: 5 }],
      desiredTime: 4,
    })

    expect(result.zScore).toBeNull()
    expect(result.probability).toBe(0)
    expect(typeof result.note).toBe('string')
  })

  it('treats multiple zero-variance tasks as certain when the deadline is met', () => {
    const result = onTimeProbability({
      tasks: [
        { optimistic: 5, mostLikely: 5, pessimistic: 5 },
        { optimistic: 2, mostLikely: 2, pessimistic: 2 },
      ],
      desiredTime: 7,
    })

    expect(result.totalExpectedTime).toBe(7)
    expect(result.zScore).toBeNull()
    expect(result.probability).toBe(1)
  })

  it('stays JSON-safe in the zero-variance case', () => {
    const result = onTimeProbability({
      tasks: [{ optimistic: 5, mostLikely: 5, pessimistic: 5 }],
      desiredTime: 4,
    })

    expect(JSON.parse(JSON.stringify(result))).toEqual(result)
  })

  it('throws a RangeError labelled with the task index and name', () => {
    const error = getThrownError(() =>
      onTimeProbability({
        tasks: [
          validTasks[0],
          { name: 'Broken task', optimistic: 5, mostLikely: 3, pessimistic: 8 },
        ],
        desiredTime: 12,
      }),
    )

    expect(error).toBeInstanceOf(RangeError)
    expect((error as Error).message).toBe(
      'Task 2 (Broken task): Optimistic (O) must be less than or equal to Most Likely (M).',
    )
  })
})

describe('onTimeProbabilityOutputSchema', () => {
  it('accepts the normal result', () => {
    const result = onTimeProbability({ tasks: validTasks, desiredTime: 12 })

    expect(onTimeProbabilityOutputSchema.safeParse(result).success).toBe(true)
  })

  it('accepts the zero-variance result', () => {
    const result = onTimeProbability({
      tasks: [{ optimistic: 5, mostLikely: 5, pessimistic: 5 }],
      desiredTime: 4,
    })

    expect(onTimeProbabilityOutputSchema.safeParse(result).success).toBe(true)
  })

  it('rejects a probability above 1', () => {
    const result = onTimeProbability({ tasks: validTasks, desiredTime: 12 })

    expect(
      onTimeProbabilityOutputSchema.safeParse({ ...result, probability: 1.5 }).success,
    ).toBe(false)
  })

  it('rejects a non-finite z-score', () => {
    const result = onTimeProbability({ tasks: validTasks, desiredTime: 12 })

    expect(
      onTimeProbabilityOutputSchema.safeParse({ ...result, zScore: Infinity }).success,
    ).toBe(false)
  })
})
