import { describe, it, expect } from 'vitest'
import { calculateInverseNormalCDF } from '../calculateInverseNormalCDF'
import { calculateProbability } from '../calculateProbability'

describe('calculateInverseNormalCDF', () => {
  it('returns 0 for a probability of 0.5', () => {
    expect(calculateInverseNormalCDF(0.5)).toBe(0)
  })

  it('returns the 90th percentile z-score for 0.9', () => {
    expect(calculateInverseNormalCDF(0.9)).toBeCloseTo(1.281551565545, 8)
  })

  it('returns the 95th percentile z-score for 0.95', () => {
    expect(calculateInverseNormalCDF(0.95)).toBeCloseTo(1.644853626951, 8)
  })

  it('returns the 97.5th percentile z-score for 0.975', () => {
    expect(calculateInverseNormalCDF(0.975)).toBeCloseTo(1.959963984540, 8)
  })

  it('returns the 10th percentile z-score for 0.1', () => {
    expect(calculateInverseNormalCDF(0.1)).toBeCloseTo(-1.281551565545, 8)
  })

  it('returns the 1st percentile z-score for 0.01', () => {
    expect(calculateInverseNormalCDF(0.01)).toBeCloseTo(-2.326347874041, 8)
  })

  it('handles probabilities in the lower tail', () => {
    expect(calculateInverseNormalCDF(0.001)).toBeCloseTo(-3.090232306168, 8)
    expect(calculateInverseNormalCDF(0.0001)).toBeCloseTo(-3.719016485456, 8)
  })

  it('is symmetric around 0.5', () => {
    expect(calculateInverseNormalCDF(0.25)).toBeCloseTo(-calculateInverseNormalCDF(0.75), 8)
    expect(calculateInverseNormalCDF(0.01)).toBeCloseTo(-calculateInverseNormalCDF(0.99), 8)
  })

  it('round-trips through the forward normal CDF', () => {
    for (const probability of [0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99]) {
      const z = calculateInverseNormalCDF(probability)
      expect(calculateProbability(z)).toBeCloseTo(probability, 3)
    }
  })

  it('rejects 0 and 1', () => {
    expect(() => calculateInverseNormalCDF(0)).toThrow(RangeError)
    expect(() => calculateInverseNormalCDF(1)).toThrow(RangeError)
  })

  it('rejects values outside (0, 1)', () => {
    expect(() => calculateInverseNormalCDF(-0.5)).toThrow(RangeError)
    expect(() => calculateInverseNormalCDF(1.5)).toThrow(RangeError)
  })

  it('rejects non-finite values', () => {
    expect(() => calculateInverseNormalCDF(NaN)).toThrow(RangeError)
    expect(() => calculateInverseNormalCDF(Infinity)).toThrow(RangeError)
    expect(() => calculateInverseNormalCDF(-Infinity)).toThrow(RangeError)
  })
})
