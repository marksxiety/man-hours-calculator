<p align="center">
  <img src="./public/man-hrs-banner.png" alt="Man-Hours Calculator" width="600" />
</p>

<p align="center">
  <a href="https://github.com/marksxiety/man-hours-calculator/actions/workflows/tests.yml">
    <img src="https://github.com/marksxiety/man-hours-calculator/actions/workflows/tests.yml/badge.svg" alt="Tests">
  </a>
  <a href="https://github.com/marksxiety/man-hours-calculator/actions/workflows/build.yml">
    <img src="https://github.com/marksxiety/man-hours-calculator/actions/workflows/build.yml/badge.svg" alt="Build">
  </a>
  <a href="https://github.com/marksxiety/man-hours-calculator/actions/workflows/lints.yml">
    <img src="https://github.com/marksxiety/man-hours-calculator/actions/workflows/lints.yml/badge.svg" alt="Lint">
  </a>
</p>

<p align="center">
  <a href="https://github.com/marksxiety/man-hours-calculator/releases/latest">
    <img src="https://img.shields.io/github/v/release/marksxiety/man-hours-calculator?label=latest%20release" alt="Release">
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="MIT License">
  </a>
</p>

> "It'll probably take two days." Three weeks later, it's still not done — and nobody can say exactly where the estimate fell apart.

Every developer has quoted a task off gut feeling and paid for it later. **Man-Hours Calculator** replaces that gut feeling with a disciplined, statistical estimate — using **PERT (Program Evaluation and Review Technique)**, a technique project managers have relied on for decades to turn uncertainty into a defensible number.

---

## Goals

To eliminate **Estimation Debt** by applying a mathematical approach to quoting that accounts for uncertainty — giving developers and stakeholders the same transparent, defensible number to plan around.

- **Real-time computation:** Updates expected duration, standard deviation, and variance as you enter estimates.
- **Probability analysis:** Shows the chance of finishing within a target deadline based on accumulated project variance.
- **Developer feedback loop:** Makes the mathematical impact of each estimate visible so unrealistic inputs can be corrected early.

---

## Understanding the Math

The calculator uses **PERT three-point estimation**. Instead of providing a single number, you provide three estimates for every task:

1. **Optimistic (O):** The "perfect world" scenario — no blockers or surprises.
2. **Most Likely (M):** The most realistic, frequent outcome under normal conditions.
3. **Pessimistic (P):** The "worst-case" scenario — unexpected bugs or hidden dependencies.

### Expected Duration (E)

The expected duration is a weighted average that leans toward the most likely estimate while still accounting for the optimistic and pessimistic outcomes:

$$E = \frac{O + 4M + P}{6}$$

The `4M` weight reflects real-world behavior: outcomes cluster around what is most likely. Pure averages treat all scenarios equally, which often overestimates uncertainty.

### Standard Deviation (σ)

Standard deviation measures the spread between the optimistic and pessimistic estimates:

$$\sigma = \frac{P - O}{6}$$

- **Small σ:** Signals high confidence; the task is well understood.
- **Large σ:** Acts as a warning sign; the task is unpredictable or poorly scoped.

### Variance (σ²)

Variance is the key to project-level uncertainty:

$$\sigma^2 = \left(\frac{P - O}{6}\right)^2$$

While standard deviations cannot be added together, variances can. For a project made of sequential, independent tasks:

$$E_{\text{project}} = \sum_i E_i \qquad \sigma^2_{\text{project}} = \sum_i \sigma^2_i \qquad \sigma_{\text{project}} = \sqrt{\sigma^2_{\text{project}}}$$

Higher cumulative variance means a wider, less predictable delivery window.

### On-Time Probability

For a target deadline $T$, the on-time probability is the normal CDF $\Phi(Z)$ of the standard score:

$$Z = \frac{T - E_{\text{project}}}{\sigma_{\text{project}}}$$

To find the duration needed for a target probability $p$, invert the same model:

$$T_p = E_{\text{project}} + \Phi^{-1}(p)\,\sigma_{\text{project}}$$

These probabilities rely on a normal approximation, which works best with several tasks. For a single task, the result is rough.

### Confidence Intervals

| Range  | Interpretation                                |
| ------ | --------------------------------------------- |
| E ± 1σ | ~68% chance of finishing within this window   |
| E ± 2σ | ~95% chance of finishing within this window   |
| E ± 3σ | ~99.7% chance of finishing within this window |

---

## Glossary of Terms

- **PERT:** Program Evaluation and Review Technique — a statistical tool used in project management.
- **Estimation Debt:** The accumulated cost of optimistic guesses that ignore technical reality.
- **Sigma (σ):** A statistical term for Standard Deviation; used here to represent task-level risk.
- **Variance (σ²):** The square of standard deviation; project variances are summed to measure total uncertainty.
- **Expected Duration (E):** The final number used for planning, derived from the weighted PERT formula.

---

## MCP for AI Coding Tools

Use Man-Hours Calculator’s PERT tools from your AI coding agent for task and project estimates, on-time probability, deadline calculations, and PERT guidance.

See the [MCP tool reference](./api/README.md) for tool descriptions, example prompts, requests, limits, and errors.

---

## Links

- [Getting Started](./docs/getting-started.md) — Setup and installation.
- [Usage Guide](./docs/usage.md) — How to use the app effectively.
- [Testing Guide](./docs/tests.md) — Unit testing and build verification.
- [MCP Tool Reference](./api/README.md) — MCP tools, example prompts, requests, limits, and errors.

---

## MIT License

Licensed under the [MIT License](./LICENSE).

Copyright (c) 2026 marksxiety
