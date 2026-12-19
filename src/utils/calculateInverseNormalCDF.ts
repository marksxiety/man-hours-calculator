/**
 * Inverse standard normal CDF (probit function): returns the z-score whose
 * lower-tail probability is `probability`.
 *
 * Uses Peter Acklam's rational approximation (relative error < 1.15e-9).
 */

// Central region coefficients.
const A = [
    -3.969683028665376e+01,
    2.209460984245205e+02,
    -2.759285104469687e+02,
    1.383577518672690e+02,
    -3.066479806614716e+01,
    2.506628277459239e+00,
];

const B = [
    -5.447609879822406e+01,
    1.615858368580409e+02,
    -1.556989798598866e+02,
    6.680131188771972e+01,
    -1.328068155288572e+01,
];

// Tail region coefficients.
const C = [
    -7.784894002430293e-03,
    -3.223964580411365e-01,
    -2.400758277161838e+00,
    -2.549732539343734e+00,
    4.374664141464968e+00,
    2.938163982698783e+00,
];

const D = [
    7.784695709041462e-03,
    3.224671290700398e-01,
    2.445134137142996e+00,
    3.754408661907416e+00,
];

// Boundary between the central approximation and the two tail approximations.
const P_LOW = 0.02425;
const P_HIGH = 1 - P_LOW;

/**
 * @throws RangeError when `probability` is not a finite number strictly
 *   between 0 and 1.
 */
export function calculateInverseNormalCDF(probability: number): number {
    if (!Number.isFinite(probability) || probability <= 0 || probability >= 1) {
        throw new RangeError('Probability must be greater than 0 and less than 1.');
    }

    if (probability < P_LOW) {
        const q = Math.sqrt(-2 * Math.log(probability));
        return (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) /
            ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
    }

    if (probability > P_HIGH) {
        const q = Math.sqrt(-2 * Math.log(1 - probability));
        return -(((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) /
            ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
    }

    const q = probability - 0.5;
    const r = q * q;
    return (((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) * q /
        (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1);
}
