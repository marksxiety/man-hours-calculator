import { serve } from '@hono/node-server';
import mcp from '../api/mcp';

const port = Number(process.env.MCP_PORT ?? 3001);

serve({ fetch: mcp.fetch, port }, (info) => {
    console.log(`MCP dev server listening on http://localhost:${info.port}`);
});
