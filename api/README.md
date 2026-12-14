# PERT MCP Server (`api/mcp.ts`)

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that exposes the Man-Hours Calculator's PERT math as an MCP tool. It runs as a single serverless endpoint at `/api/mcp` and reuses the same pure functions as the web app, so the AI and the website always produce the same numbers.

- **Transport:** Streamable HTTP (JSON-RPC 2.0 over HTTP POST)
- **Endpoint:** `POST /api/mcp`
- **Auth:** none (the tool only does math and stores nothing)
- **State:** stateless; nothing is saved between calls
- **Tools:** one — `estimate_task`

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

### Beyond a single task

The web app aggregates several tasks — it sums expected times, sums variances (standard deviations cannot be added, variances can), and derives a z-score and an on-time probability from the normal CDF. The MCP server exposes single-task math only.

### Assumptions and limits

- Results are only as good as the estimates. The tool never guesses values; they must come from the user.
- All values use **one consistent time unit** (hours, days, ...). The server does not convert units.

---

## Tools

`tools/list` returns one tool: `estimate_task`.

Input is validated in two stages:

- **Shape** — `optimistic`, `mostLikely` and `pessimistic` must all be finite numbers `>= 0`. Enforced by the tool's input schema, so failures are caught by the SDK before the handler runs (see [Errors](#errors)).
- **Order** — `optimistic <= mostLikely <= pessimistic`. Enforced inside the tool, so failures come back as an `isError` tool result.

Registered description:

> Calculate expected time, standard deviation, and variance for one task. Requires optimistic <= mostLikely <= pessimistic.

### `estimate_task`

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

Results are returned twice: as `structuredContent`, which is validated against the tool's output schema, and as a `text` block containing the same JSON.

---

## Errors

Bad arguments never produce a JSON-RPC error envelope. Every failure comes back as a tool result with `isError: true`, so the client can read the reason and retry.

### Order violated

`optimistic > mostLikely` or `mostLikely > pessimistic` throws a `RangeError` inside `estimateTask`, which `api/mcp.ts` converts into a tool result naming the broken rule:

```json
{
  "isError": true,
  "content": [{
    "type": "text",
    "text": "Optimistic (O) must be less than or equal to Most Likely (M)."
  }]
}
```

When both comparisons fail, the two sentences are joined with a single space:

> Optimistic (O) must be less than or equal to Most Likely (M). Most Likely (M) must be less than or equal to Pessimistic (P).

### Shape invalid

A missing field, a string, a negative number, `NaN` or `Infinity` is rejected by the MCP SDK before the tool handler runs. `mcp-handler` reports that validation error as an `isError` result, prefixed and naming the offending field:

```json
{
  "isError": true,
  "content": [{
    "type": "text",
    "text": "Input validation error: Invalid arguments for tool estimate_task: optimistic: Optimistic estimate must be a non-negative number."
  }]
}
```

The text after the field name comes from `estimateTaskInputSchema`.

### Other failures

The handler wraps `estimateTask` in a `try`/`catch`, so any other thrown error is also returned as `isError: true`, with `Invalid estimates.` as the text when the thrown value is not an `Error`. Nothing is logged, so a bug in the math looks the same as bad input in the response.

---

## Example conversation

> **User:** One task: best case 2 days, likely 5, worst case 14. What should I plan for?
>
> 1. The AI calls `estimate_task` with `{ "optimistic": 2, "mostLikely": 5, "pessimistic": 14 }`.
> 2. It gets back `{ "expectedTime": 6, "standardDeviation": 2, "variance": 4 }`.
> 3. It answers: plan for about 6 days, with roughly ±2 days of spread.
>
> If the AI sends `optimistic: 5, mostLikely: 3`, the tool returns `isError` with "Optimistic (O) must be less than or equal to Most Likely (M).", so it can correct the numbers and retry.

---

## Project layout

```
api/
  mcp.ts                     registers estimate_task; maps thrown errors to isError
  README.md
src/utils/
  calculateExpectedTime.ts
  calculateStandardDeviation.ts
  calculateVariance.ts
  validateEstimates.ts       order rules and message text
  constants.ts               PERT_WEIGHT_DIVISOR / PERT_SIGMA_DIVISOR
  mcp/estimateTask.ts        input/output schemas + estimateTask()
scripts/
  mcp-server.ts              Hono dev server for api/mcp.ts
```

The `src/utils/` functions are plain TypeScript with no Vue or browser imports, so both the web app and `api/mcp.ts` import them. Order violations are thrown by the functions (`RangeError`) and converted to `isError` results by the catch-all in `api/mcp.ts`.

---

## Running locally

A Vite SPA does not serve the `api/` folder under `vite dev`, so run the MCP handler separately. The repo has a script for it:

```bash
npm run mcp        # scripts/mcp-server.ts → http://localhost:3001/api/mcp
```

Set `MCP_PORT` to change the port (default `3001`). Alternatively, `npx vercel dev` runs the app and `api/mcp.ts` together at `http://localhost:3000/api/mcp`.

Then test with the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector@latest
```

Choose the **Streamable HTTP** transport, enter the URL of whichever server you started, connect, and call `estimate_task`. Test both failure paths:

| Input | Expected |
|---|---|
| `{ "optimistic": 5, "mostLikely": 3, "pessimistic": 8 }` | `isError: true` — "Optimistic (O) must be less than or equal to Most Likely (M)." |
| `{ "optimistic": -1, "mostLikely": 5, "pessimistic": 14 }` | `isError: true` — "Input validation error: Invalid arguments for tool estimate_task: optimistic: Optimistic estimate must be a non-negative number." |

### Manual calls with curl

```bash
# list tools
curl -X POST http://localhost:3001/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

# call the tool
curl -X POST http://localhost:3001/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"estimate_task","arguments":{"optimistic":2,"mostLikely":5,"pessimistic":14}}}'
```

The `Accept` header must list both content types, and the response may be framed as server-sent events (`data: {...}`).

---

## Deployment

The endpoint deploys with the rest of the repo through the Vercel Git integration; no separate project is needed.

- The SPA rewrite in `vercel.json` already excludes `/api`: `"source": "/:path((?!api/).*)"` to `"destination": "/index.html"`.
- Preview deployments may sit behind Vercel deployment protection, which blocks unauthenticated requests. Use a bypass token or disable protection for testing.

### Connecting a client

Add the deployed URL as a remote MCP server in your client:

```
https://<your-app>.vercel.app/api/mcp
```

For example, in Claude Code:

```bash
claude mcp add --transport http pert https://<your-app>.vercel.app/api/mcp
```

(Check `claude mcp add --help` if the syntax differs in your version.)

---

## Dependencies

- `mcp-handler` ^2.5.0 (turns the server definition into a Web-standard request handler)
- `@modelcontextprotocol/sdk` ^1.32.2
- `zod` ^4.6.7 (input/output schemas)

Check the `mcp-handler` documentation for the exact `registerTool` signature of the installed version.
