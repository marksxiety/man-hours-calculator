# Setup

How to set up the Man-Hours Calculator on your local machine.

## Prerequisites

- **Node.js** v20 or higher
- **npm** (included with Node.js)

Verify your installation:

```bash
node --version  # v20 or higher
npm --version
```

## Installation

```bash
git clone https://github.com/marksxiety/man-hours-calculator.git
cd man-hours-calculator
npm install
```

This installs all required packages, including Vue 3, TypeScript, and TailwindCSS.

## Running the App

### Development Server

```bash
npm run dev
```

Open `http://localhost:5173` in your browser (another port is used if 5173 is taken).

The dev server supports:

- Hot Module Replacement (HMR), so changes appear instantly
- TypeScript checking
- Vue SFC compilation

### Demo Mode

Launches the app with sample projects and tasks, useful for screenshots and demos.

```bash
npm run dev:demo
```

This opens the Project Vault at `http://localhost:5173/projects` with ten seeded projects (three pinned).

- Demo data is stored under a separate key (`man-hours-projects-demo`), so your real saved projects are never read or overwritten.
- Edits made in demo mode persist across refreshes.
- To force a reset, bump `DEMO_SEED_VERSION` in `src/demo/projects.ts`.

### MCP Server (Optional)

Runs a local server for MCP-compatible AI clients.

```bash
npm run mcp
```

Connect your client to `http://127.0.0.1:3001/mcp`. Press `Ctrl+C` to stop the server.

The server binds to loopback by default. Use `MCP_HOST` or `MCP_PORT` to change this.

See the [MCP Tool Reference](../api/README.md) for available tools and request limits.

## Code Quality

| Task | Command |
|---|---|
| Run tests (watch mode) | `npm run test` |
| Run tests with UI | `npm run test:ui` |
| Run tests once (CI mode) | `npm run test:run` |
| Type check (no output files) | `npm run type-check` |
| Check lint errors | `npm run lint:check` |
| Auto-fix lint errors | `npm run lint` |

## Production Build

```bash
npm run build    # Creates an optimized build in dist/
npm run preview  # Serves the build locally for testing before deployment
```

## Next Steps

- [Usage Guide](./usage.md): how to use the application
- [README](../README.md): overview of the PERT methodology