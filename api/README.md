# PERT MCP Server (`api/mcp.ts`)

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that exposes the Man-Hours Calculator's PERT math as tools an AI client can call. It runs as a single serverless endpoint at `/api/mcp` and reuses the same pure functions as the web app, so the AI and the website always produce the same numbers.

- **Transport:** Streamable HTTP (JSON-RPC 2.0 over HTTP POST)
- **Endpoint:** `POST /api/mcp`
- **Auth:** none (the tools only do math and store nothing)
- **State:** stateless; nothing is saved between calls

---

## What is PERT?

PERT (Program Evaluation and Review Technique) replaces a single-number estimate with a three-point estimate:

| Term | Meaning |
|---|---|
| **O**, Optimistic | Best case: no blockers, no surprises |
| **M**, Most likely | The realistic outcome under normal conditions |
| **P**, Pessimistic | Worst case: unexpected bugs, hidden dependencies |

From these, three values are derived per task:

| Value | Formula | Meaning |
|---|---|---|
| Expected time (E) | `(O + 4M + P) / 6` | The number to use for planning |
| Standard deviation (σ) | `(P - O) / 6` | How uncertain the task is. Small = well understood, large = unpredictable |
| Variance (σ²) | `σ²` | Used to combine risk across tasks |

For a **project** made of several tasks:

- Total expected time = sum of each task's E
- Total variance = sum of each task's variance (standard deviations cannot be added, variances can)
- Total σ = `√(total variance)`
- Z-score = `(desiredTime - totalExpected) / totalσ`
- On-time probability = the normal CDF of the Z-score, Φ(Z)

Confidence ranges around the total expected time:

| Range | Chance of finishing inside it |
|---|---|
| E ± 1σ | ~68% |
| E ± 2σ | ~95% |
| E ± 3σ | ~99.7% |

### Assumptions and limits

- Tasks are treated as **sequential and independent**. If tasks run in parallel, the summed total overestimates the duration.
- Probabilities rely on a **normal approximation**, which works best with several tasks. For a single task it is rough.
- Results are only as good as the estimates. The tools never guess estimates; they must come from the user.
- All values use **one consistent time unit** (hours, days, ...). The server does not convert units.

---

## Tools

Every tool rejects input unless `optimistic <= mostLikely <= pessimistic` and all values are `>= 0`.

A **task** is:

```json
{ "name": "optional label", "optimistic": 2, "mostLikely": 5, "pessimistic": 14 }
```

### 1. `estimate_task`

PERT estimate for a single task.

**Input**

| Field | Type | Description |
|---|---|---|
| `optimistic` | number >= 0 | Best-case duration |
| `mostLikely` | number >= 0 | Most realistic duration |
| `pessimistic` | number >= 0 | Worst-case duration |

**Output**

| Field | Description |
|---|---|
| `expectedTime` | `(O + 4M + P) / 6` |
| `standardDeviation` | `(P - O) / 6` |
| `variance` | `standardDeviation²` |

**Example**

```json
// input
{ "optimistic": 2, "mostLikely": 5, "pessimistic": 14 }
// output
{ "expectedTime": 6, "standardDeviation": 2, "variance": 4 }
```

### 2. `estimate_project`

PERT estimate for a list of tasks, with totals and confidence ranges.

**Input**

| Field | Type | Description |
|---|---|---|
| `tasks` | task[] | One or more tasks (see the task shape above) |

**Output**

| Field | Description |
|---|---|
| `tasks[]` | Per-task `expectedTime`, `standardDeviation`, `variance` |
| `totalExpectedTime` | Sum of expected times |
| `totalVariance` | Sum of variances |
| `totalStandardDeviation` | `√totalVariance` |
| `confidenceIntervals` | 1σ, 2σ and 3σ ranges around the total |

**Example**

```json
// input
{
  "tasks": [
    { "name": "API integration", "optimistic": 2, "mostLikely": 5, "pessimistic": 14 },
    { "name": "UI polish",       "optimistic": 3, "mostLikely": 3, "pessimistic": 9 }
  ]
}
// output (abridged)
{
  "totalExpectedTime": 10,
  "totalVariance": 5,
  "totalStandardDeviation": 2.236,
  "confidenceIntervals": {
    "oneSigma":   [7.76, 12.24],
    "twoSigma":   [5.53, 14.47],
    "threeSigma": [3.29, 16.71]
  }
}
```

### 3. `on_time_probability`

Probability of finishing the whole project within a target time.

**Input**

| Field | Type | Description |
|---|---|---|
| `tasks` | task[] | Tasks in the project |
| `desiredTime` | number >= 0 | Target total duration, same unit as the tasks |

**Output**

| Field | Description |
|---|---|
| `totalExpectedTime` | Sum of expected times |
| `totalVariance` | Sum of variances |
| `zScore` | `(desiredTime - totalExpectedTime) / √totalVariance`, or `null` when total variance is 0 |
| `probability` | Chance of finishing within `desiredTime`, from 0 to 1 |
| `note` | optional; present only when total variance is 0, explaining why the result is certain or impossible |

**Example**

```json
// input: same two tasks as above
{ "tasks": [ ... ], "desiredTime": 12 }
// output
{ "totalExpectedTime": 10, "totalVariance": 5, "zScore": 0.894, "probability": 0.814 }
```

Edge case: if total variance is 0 (every task has `O = P`) there is no uncertainty. The result is certain if `desiredTime >= totalExpectedTime`, impossible otherwise — the tool returns `zScore: null`, `probability` of 1 or 0, and a `note` explaining why, instead of returning `Infinity` or `NaN`.

### 4. `deadline_for_probability`

Given project task estimates (O, M, P) and a target probability, returns the total project duration needed to finish on time with that probability, using the PERT normal approximation. Inverse of `on_time_probability`. The approximation is less accurate for projects with only a few tasks.

**Input**

| Field | Type | Description |
|---|---|---|
| `tasks` | task[] | Tasks in the project |
| `targetProbability` | number, `0 < p < 1` | The probability that the whole project finishes by the required time (`0.9` = 90%) |

**Output**

| Field | Description |
|---|---|
| `totalExpectedTime` | Sum of expected times |
| `totalStandardDeviation` | `√totalVariance` |
| `zRequired` | Z-score for the requested target probability (inverse normal CDF) |
| `requiredTime` | `totalExpectedTime + zRequired × totalStandardDeviation` |

**Example**

```json
// input: same two tasks, targetProbability 0.9
{ "tasks": [ ... ], "targetProbability": 0.9 }
// output
{ "totalExpectedTime": 10, "totalStandardDeviation": 2.236, "zRequired": 1.2816, "requiredTime": 12.87 }
```

At `targetProbability: 0.95` the same tasks give `zRequired ≈ 1.645` and `requiredTime ≈ 13.68`.

### 5. `get_pert_guide`

Returns explanatory text about PERT so the AI can answer "what does this mean?" questions from the project's own wording.

**Input**

| Field | Type | Description |
|---|---|---|
| `topic` | optional enum | `overview`, `formula`, `standard-deviation`, `variance`, `confidence-intervals`, `z-score`, `assumptions`, `glossary` |

**Output:** plain text for the requested topic (the overview if no topic is given).
