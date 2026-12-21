# MCP Tool Reference

Man-Hours Calculator exposes its PERT calculations over [MCP (Model Context Protocol)](https://modelcontextprotocol.io) so AI coding tools can estimate tasks and projects, calculate on-time probability and required deadlines, and retrieve PERT guidance. The tools reuse the same calculation functions as the web app.

The underlying PERT model and formulas are documented in the root [Understanding the Math](../README.md#understanding-the-math) section.

## Tools and When to Use Them

| Tool | Use when |
| --- | --- |
| [`estimate_task`](#estimate-task) | You need expected time, standard deviation, and variance for one task. |
| [`estimate_project`](#estimate-project) | You need per-task results plus project totals and confidence ranges. |
| [`on_time_probability`](#on-time-probability) | You know the deadline and want the chance of finishing within it. |
| [`deadline_for_probability`](#deadline-for-probability) | You know the desired chance and want the required project duration. |
| [`get_pert_guide`](#get-pert-guide) | You need the formulas, assumptions, or help choosing a tool. |

Every calculation tool expects optimistic (O), most likely (M), and pessimistic (P) estimates with `O <= M <= P` in one consistent time unit.

---

## Example Prompts

- "Estimate a task with optimistic 2, most likely 5, and pessimistic 14."
- "Summarize these project tasks: API integration 2/5/14, UI polish 3/3/9."
- "What's the chance the project finishes within 12 days?"
- "How many days do we need for a 90% chance of finishing on time?"
- "Explain the PERT formulas, assumptions, and which tool to use."

---

## Request Reference

Successful tool calls return both `structuredContent` and a JSON text content block. Invalid inputs return an error result (`isError: true`) with a text explanation.

Every calculation tool rejects input unless `optimistic <= mostLikely <= pessimistic` and all values are `>= 0`. (`get_pert_guide` takes no input.)

A **task** is:

```json
{ "name": "optional label", "optimistic": 2, "mostLikely": 5, "pessimistic": 14 }
```

<a id="estimate-task"></a>

### 1. `estimate_task`

Returns the expected duration, standard deviation, and variance for a single task.

**Input**

| Field | Type | Description |
|---|---|---|
| `optimistic` | number >= 0 | Best-case duration |
| `mostLikely` | number >= 0 | Most realistic duration |
| `pessimistic` | number >= 0 | Worst-case duration |

**Output**

| Field | Description |
|---|---|
| `expectedTime` | Expected duration for the task |
| `standardDeviation` | Standard deviation for the task |
| `variance` | Squared standard deviation for the task |

**Example**

```json
// input
{ "optimistic": 2, "mostLikely": 5, "pessimistic": 14 }
// output
{ "expectedTime": 6, "standardDeviation": 2, "variance": 4 }
```

<a id="estimate-project"></a>

### 2. `estimate_project`

Returns per-task results for a list of tasks, plus project totals and confidence ranges.

**Input**

| Field | Type | Description |
|---|---|---|
| `tasks` | task[] | One or more tasks (see the task shape above) |

**Output**

| Field | Description |
|---|---|
| `tasks[]` | Per-task `expectedTime`, `standardDeviation`, and `variance` |
| `totalExpectedTime` | Sum of expected times |
| `totalVariance` | Sum of task variances |
| `totalStandardDeviation` | Square root of total variance |
| `confidenceIntervals` | 1σ, 2σ, and 3σ ranges around the total |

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

<a id="on-time-probability"></a>

### 3. `on_time_probability`

Returns the probability of finishing the whole project within a target duration.

**Input**

| Field | Type | Description |
|---|---|---|
| `tasks` | task[] | Tasks in the project |
| `desiredTime` | number >= 0 | Target total duration, in the same unit as the tasks |

**Output**

| Field | Description |
|---|---|
| `totalExpectedTime` | Sum of expected times |
| `totalVariance` | Sum of task variances |
| `zScore` | Standard score for `desiredTime`; `null` when total variance is 0 |
| `probability` | Chance of finishing within `desiredTime`, from 0 to 1 |
| `note` | Optional; present only when total variance is 0, explaining why the result is certain or impossible |

**Example**

```json
// input: same two tasks as above
{ "tasks": [ ... ], "desiredTime": 12 }
// output
{ "totalExpectedTime": 10, "totalVariance": 5, "zScore": 0.894, "probability": 0.814 }
```

**Edge case:** If total variance is 0 (every task has `O = P`), there is no uncertainty. The result is certain if `desiredTime >= totalExpectedTime`, and impossible otherwise. The tool returns `zScore: null`, a `probability` of 1 or 0, and a `note` explaining why, instead of returning `Infinity` or `NaN`.

<a id="deadline-for-probability"></a>

### 4. `deadline_for_probability`

Given project task estimates (O, M, P) and a target probability, returns the total project duration needed to finish on time with that probability. This is the inverse of `on_time_probability`; the normal approximation is less accurate for projects with only a few tasks.

**Input**

| Field | Type | Description |
|---|---|---|
| `tasks` | task[] | Tasks in the project |
| `targetProbability` | number, `0 < p < 1` | The probability that the whole project finishes by the required time (`0.9` = 90%) |

**Output**

| Field | Description |
|---|---|
| `totalExpectedTime` | Sum of expected times |
| `totalStandardDeviation` | Square root of total variance |
| `zRequired` | Standard score for the requested target probability |
| `requiredTime` | Total duration needed to meet the target probability |

**Example**

```json
// input: same two tasks, targetProbability 0.9
{ "tasks": [ ... ], "targetProbability": 0.9 }
// output
{ "totalExpectedTime": 10, "totalStandardDeviation": 2.236, "zRequired": 1.2816, "requiredTime": 12.87 }
```

At `targetProbability: 0.95` the same tasks give `zRequired ≈ 1.645` and `requiredTime ≈ 13.68`.

<a id="get-pert-guide"></a>

### 5. `get_pert_guide`

Returns a reference guide to PERT three-point estimation as implemented by this server: formulas, assumptions, and which tool to call for which question. Call this first if unsure how to use the other tools.

**Input:** none (empty object).

**Output**

| Field | Description |
|---|---|
| `overview` | What PERT three-point estimation is |
| `inputs` | Definitions of O, M, P, the `O <= M <= P` rule, and units |
| `formulas` | Formula strings for expected time, standard deviation, variance, project totals, Z-score, probability, and target-probability inversion |
| `tools` | One `{ name, useWhen }` entry per registered tool |
| `assumptions` | Model assumptions and limits |
| `example` | Worked example with real numbers matching the tool results |

**Example response (abridged)**

```json
{
  "overview": "PERT (Program Evaluation and Review Technique) replaces a single-point duration estimate...",
  "formulas": {
    "expectedTime": "...",
    "standardDeviation": "...",
    "variance": "..."
  },
  "tools": [
    { "name": "estimate_task", "useWhen": "One task's expected time, standard deviation and variance from O, M and P..." },
    { "name": "estimate_project", "useWhen": "Per-task results for a list of tasks plus project totals..." },
    { "name": "on_time_probability", "useWhen": "Chance the whole project finishes within a desiredTime..." },
    { "name": "deadline_for_probability", "useWhen": "Total project duration needed to reach a targetProbability..." },
    { "name": "get_pert_guide", "useWhen": "This static reference..." }
  ],
  "assumptions": ["Tasks are summed as sequential...", "..."],
  "example": {
    "estimateTask": {
      "input": { "optimistic": 2, "mostLikely": 5, "pessimistic": 14 },
      "output": { "expectedTime": 6, "standardDeviation": 2, "variance": 4 }
    }
  }
}
```

---

## Limits and Errors

- Request bodies may be up to **1 MiB**; larger requests return HTTP 413 with a JSON-RPC error.
- Project tools accept **1–1,000 tasks**. Task names may be up to **200 characters**.
- Estimate values and `desiredTime` must be between **0 and 1,000,000,000,000**, inclusive. `targetProbability` must be strictly between 0 and 1.
- Invalid tool arguments and invalid estimate ordering return MCP tool errors (`isError: true`) with a text explanation. Unexpected calculation failures return a generic tool error; the detailed error is written to the server's runtime log.
- Malformed HTTP/JSON-RPC requests receive an appropriate HTTP/JSON-RPC error. Internal handler failures return a generic internal-server error and are logged without including request arguments.

---

## Behavior and Assumptions

- Tasks are treated as **sequential and independent**. If tasks run in parallel, the summed total overestimates the duration.
- Probabilities rely on a **normal approximation**, which works best with several tasks. For a single task it is rough.
- Results are only as good as the estimates. The tools never guess estimates; they must come from the user.
- All values use **one consistent time unit** (hours, days, ...). The server does not convert units.
