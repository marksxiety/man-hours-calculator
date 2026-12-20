# MCP Server API

Man-Hours Calculator includes a local [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that exposes its PERT calculations to AI coding tools. AI clients can call the tools below over Streamable HTTP; the server reuses the same calculation functions as the web app.

The underlying PERT model and formulas are documented in the root [Understanding the Math](../README.md#understanding-the-math) section.

## Server

- **Start:** `npm run mcp`
- **Local URL:** `http://127.0.0.1:3001` (override with `MCP_PORT`; override the loopback bind with `MCP_HOST`)
- **Local paths:** `/` and `/mcp`; other paths return 404
- **Handler:** `api/mcp.ts` (implementation: `api/_handler.ts`; local runner: `scripts/mcp-server.ts`)
- **Transport:** Streamable HTTP (JSON-RPC 2.0 over HTTP POST)
- **Auth:** none — no API key, account, or sign-in required
- **State:** stateless; nothing is saved between calls

Successful tool calls return both `structuredContent` and a JSON text content block. Invalid inputs return an error result (`isError: true`) with a text explanation.

Any MCP client that supports Streamable HTTP can connect to the server URL.

### Request limits and errors

- The handler accepts request bodies up to **1 MiB** and returns HTTP 413 with a JSON-RPC error when the limit is exceeded.
- Project tools accept **1–1,000 tasks**. Task names may be up to **200 characters**.
- Estimate values and `desiredTime` must be between **0 and 1,000,000,000,000**, inclusive. `targetProbability` must be strictly between 0 and 1.
- Invalid tool arguments and invalid estimate ordering return MCP tool errors (`isError: true`). Unexpected calculation failures return a generic tool error; the detailed error is written to the server's runtime log.
- Malformed HTTP/JSON-RPC requests receive an appropriate HTTP/JSON-RPC error. Internal handler failures return a generic internal-server error and are logged without including request arguments.
- The local runner binds to `127.0.0.1` by default. It is intentionally not an authentication or rate-limiting layer; use hosting firewall controls if the public endpoint needs request-rate limits.

---

## Example Prompts

- "Estimate a task with optimistic 2, most likely 5, and pessimistic 14."
- "Summarize these project tasks: API integration 2/5/14, UI polish 3/3/9."
- "What's the chance the project finishes within 12 days?"
- "How many days do we need for a 90% chance of finishing on time?"
- "Explain the PERT formulas, assumptions, and which tool to use."

---

## Tools

Every calculation tool rejects input unless `optimistic <= mostLikely <= pessimistic` and all values are `>= 0`. (`get_pert_guide` takes no input.)

A **task** is:

```json
{ "name": "optional label", "optimistic": 2, "mostLikely": 5, "pessimistic": 14 }
```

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

## Behavior and Assumptions

- Tasks are treated as **sequential and independent**. If tasks run in parallel, the summed total overestimates the duration.
- Probabilities rely on a **normal approximation**, which works best with several tasks. For a single task it is rough.
- Results are only as good as the estimates. The tools never guess estimates; they must come from the user.
- All values use **one consistent time unit** (hours, days, ...). The server does not convert units.
