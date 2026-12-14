import { describe, it, expect } from 'vitest'
import {
  estimateTask,
  estimateTaskInputSchema,
  estimateTaskOutputSchema,
} from '../../mcp/estimateTask'

const validEstimate = { optimistic: 2, mostLikely: 5, pessimistic: 14 }

const getInputIssues = (input: unknown) => {
  const result = estimateTaskInputSchema.safeParse(input)
  expect(result.success).toBe(false)
  return result.success ? [] : result.error.issues
}

const getThrownError = (fn: () => unknown): unknown => {
  try {
    fn()
  } catch (error) {
    return error
  }
  throw new Error('Expected function to throw')
}

describe('estimateTaskInputSchema', () => {
  it('accepts a valid estimate', () => {
    const result = estimateTaskInputSchema.safeParse(validEstimate)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(validEstimate)
    }
  })

  it('accepts zero estimates', () => {
    const result = estimateTaskInputSchema.safeParse({
      optimistic: 0,
      mostLikely: 0,
      pessimistic: 0,
    })

    expect(result.success).toBe(true)
  })

  it('accepts decimal estimates', () => {
    const result = estimateTaskInputSchema.safeParse({
      optimistic: 1.5,
      mostLikely: 3.5,
      pessimistic: 7.5,
    })

    expect(result.success).toBe(true)
  })

  it('rejects a negative estimate', () => {
    const issues = getInputIssues({ ...validEstimate, optimistic: -1 })

    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({
      code: 'too_small',
      path: ['optimistic'],
      message: 'Optimistic estimate must be a non-negative number.',
    })
  })

  it('rejects NaN', () => {
    const issues = getInputIssues({ ...validEstimate, mostLikely: NaN })

    expect(issues[0]).toMatchObject({
      code: 'invalid_type',
      path: ['mostLikely'],
    })
  })

  it('rejects Infinity', () => {
    expect(
      getInputIssues({ ...validEstimate, pessimistic: Infinity })[0],
    ).toMatchObject({ code: 'invalid_type', path: ['pessimistic'] })
  })

  it('rejects -Infinity', () => {
    expect(
      getInputIssues({ ...validEstimate, pessimistic: -Infinity })[0],
    ).toMatchObject({ code: 'invalid_type', path: ['pessimistic'] })
  })

  it('rejects a non-numeric estimate', () => {
    const issues = getInputIssues({ ...validEstimate, optimistic: '5' })

    expect(issues[0]).toMatchObject({
      code: 'invalid_type',
      path: ['optimistic'],
    })
  })

  it('rejects a missing estimate', () => {
    const { optimistic, mostLikely } = validEstimate
    const issues = getInputIssues({ optimistic, mostLikely })

    expect(issues[0]).toMatchObject({
      code: 'invalid_type',
      path: ['pessimistic'],
    })
  })
})

describe('estimateTask', () => {
  it('calculates expected time, standard deviation and variance', () => {
    const result = estimateTask({ optimistic: 2, mostLikely: 5, pessimistic: 14 })

    expect(result).toEqual({
      expectedTime: 6,
      standardDeviation: 2,
      variance: 4,
    })
  })

  it('handles equal estimates', () => {
    expect(estimateTask({ optimistic: 5, mostLikely: 5, pessimistic: 5 })).toEqual({
      expectedTime: 5,
      standardDeviation: 0,
      variance: 0,
    })
  })

  it('accepts optimistic equal to most likely', () => {
    expect(estimateTask({ optimistic: 2, mostLikely: 2, pessimistic: 8 })).toEqual({
      expectedTime: 3,
      standardDeviation: 1,
      variance: 1,
    })
  })

  it('accepts most likely equal to pessimistic', () => {
    expect(estimateTask({ optimistic: 2, mostLikely: 8, pessimistic: 8 })).toEqual({
      expectedTime: 7,
      standardDeviation: 1,
      variance: 1,
    })
  })

  it('handles zero estimates', () => {
    expect(estimateTask({ optimistic: 0, mostLikely: 0, pessimistic: 0 })).toEqual({
      expectedTime: 0,
      standardDeviation: 0,
      variance: 0,
    })
  })

  it('handles decimal estimates', () => {
    const result = estimateTask({ optimistic: 1.5, mostLikely: 3.5, pessimistic: 7.5 })

    expect(result.expectedTime).toBeCloseTo(23 / 6, 10)
    expect(result.standardDeviation).toBe(1)
    expect(result.variance).toBe(1)
  })

  it('handles large estimates', () => {
    const result = estimateTask({
      optimistic: 100,
      mostLikely: 500,
      pessimistic: 1000,
    })

    expect(result.expectedTime).toBeCloseTo(516.6667, 4)
    expect(result.standardDeviation).toBe(150)
    expect(result.variance).toBe(22500)
  })

  it('returns only the documented fields', () => {
    const result = estimateTask({ optimistic: 1, mostLikely: 2, pessimistic: 3 })

    expect(Object.keys(result).sort()).toEqual([
      'expectedTime',
      'standardDeviation',
      'variance',
    ])
  })

  it('throws a RangeError when optimistic exceeds most likely', () => {
    const error = getThrownError(() =>
      estimateTask({ optimistic: 5, mostLikely: 3, pessimistic: 8 }),
    )

    expect(error).toBeInstanceOf(RangeError)
    expect((error as Error).message).toBe(
      'Optimistic (O) must be less than or equal to Most Likely (M).',
    )
  })

  it('throws a RangeError when most likely exceeds pessimistic', () => {
    const error = getThrownError(() =>
      estimateTask({ optimistic: 1, mostLikely: 8, pessimistic: 5 }),
    )

    expect(error).toBeInstanceOf(RangeError)
    expect((error as Error).message).toBe(
      'Most Likely (M) must be less than or equal to Pessimistic (P).',
    )
  })

  it('throws a RangeError with both messages when fully out of order', () => {
    const error = getThrownError(() =>
      estimateTask({ optimistic: 9, mostLikely: 5, pessimistic: 2 }),
    )

    expect(error).toBeInstanceOf(RangeError)
    expect((error as Error).message).toBe(
      'Optimistic (O) must be less than or equal to Most Likely (M). ' +
        'Most Likely (M) must be less than or equal to Pessimistic (P).',
    )
  })
})

describe('estimateTaskOutputSchema', () => {
  it('accepts the result of estimateTask', () => {
    const result = estimateTask(validEstimate)
    const parsed = estimateTaskOutputSchema.safeParse(result)

    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data).toEqual(result)
    }
  })

  it('rejects NaN values', () => {
    const parsed = estimateTaskOutputSchema.safeParse({
      expectedTime: NaN,
      standardDeviation: 1,
      variance: 1,
    })

    expect(parsed.success).toBe(false)
  })

  it('rejects Infinity values', () => {
    const parsed = estimateTaskOutputSchema.safeParse({
      expectedTime: 1,
      standardDeviation: Infinity,
      variance: 1,
    })

    expect(parsed.success).toBe(false)
  })
})
