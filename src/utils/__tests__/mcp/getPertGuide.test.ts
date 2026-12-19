import { describe, it, expect } from 'vitest'
import {
  estimateTask,
  estimateProject,
  onTimeProbability,
  deadlineForProbability,
  getPertGuide,
  getPertGuideInputSchema,
  getPertGuideOutputSchema,
} from '../../mcp'

describe('getPertGuideInputSchema', () => {
  it('accepts an empty object', () => {
    expect(getPertGuideInputSchema.safeParse({}).success).toBe(true)
  })
})

describe('getPertGuide', () => {
  it('passes the output schema', () => {
    const result = getPertGuide()

    expect(getPertGuideOutputSchema.safeParse(result).success).toBe(true)
  })

  it('lists every registered tool name with a use-when line', () => {
    const result = getPertGuide()

    expect(result.tools.map((tool) => tool.name)).toEqual([
      'estimate_task',
      'estimate_project',
      'on_time_probability',
      'deadline_for_probability',
      'get_pert_guide',
    ])
    for (const tool of result.tools) {
      expect(tool.useWhen.length).toBeGreaterThan(0)
    }
  })

  it('documents the formulas used by the tools', () => {
    const { formulas } = getPertGuide()

    expect(formulas.expectedTime).toContain('(O + 4M + P) / 6')
    expect(formulas.standardDeviation).toContain('(P - O) / 6')
    expect(formulas.variance).toContain('standardDeviation²')
    expect(formulas.projectExpectedTime).toContain('sum')
    expect(formulas.projectStandardDeviation).toContain('variance')
    expect(formulas.zScore).toContain('(desiredTime - totalExpectedTime)')
    expect(formulas.probability).toContain('normal CDF')
    expect(formulas.requiredTime).toContain('inverse normal CDF')
    expect(formulas.requiredTime).toContain('targetProbability')
  })

  it('matches the real estimate_task result for the worked example', () => {
    const { example } = getPertGuide()

    expect(estimateTask(example.estimateTask.input)).toEqual(example.estimateTask.output)
  })

  it('matches the real estimate_project result for the worked example', () => {
    const { example } = getPertGuide()

    expect(estimateProject(example.estimateProject.input)).toEqual(
      example.estimateProject.output,
    )
  })

  it('matches the real on_time_probability result for the worked example', () => {
    const { example } = getPertGuide()

    expect(onTimeProbability(example.onTimeProbability.input)).toEqual(
      example.onTimeProbability.output,
    )
  })

  it('matches the real deadline_for_probability result for the worked example', () => {
    const { example } = getPertGuide()

    expect(deadlineForProbability(example.deadlineForProbability.input)).toEqual(
      example.deadlineForProbability.output,
    )
  })

  it('returns the same static guide on every call', () => {
    expect(getPertGuide()).toBe(getPertGuide())
  })
})
