import { serve } from '@hono/node-server';
import type { Server } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import mcp from '../api/mcp';

const MCP_PATHS = new Set(['/', '/mcp']);

export interface McpServerHandle {
    server: Server;
    hostname: string;
    port: number;
    close: () => Promise<void>;
}

export interface StartMcpServerOptions {
    port?: number;
    hostname?: string;
}

export async function startMcpServer({
    port = Number(process.env.MCP_PORT ?? 3001),
    hostname = process.env.MCP_HOST ?? '127.0.0.1',
}: StartMcpServerOptions = {}): Promise<McpServerHandle> {
    if (!Number.isInteger(port) || port < 0 || port > 65_535) {
        throw new RangeError(`MCP_PORT must be an integer from 0 to 65535; received ${port}.`);
    }

    const fetch = (request: Request): Promise<Response> => {
        const { pathname } = new URL(request.url);
        if (!MCP_PATHS.has(pathname)) {
            return Promise.resolve(Response.json({ error: 'Not found.' }, { status: 404 }));
        }
        return mcp.fetch(request);
    };

    const server = serve({ fetch, port, hostname }) as Server;
    await new Promise<void>((resolveListening, rejectListening) => {
        const onError = (error: Error) => {
            server.off('listening', onListening);
            rejectListening(error);
        };
        const onListening = () => {
            server.off('error', onError);
            resolveListening();
        };
        server.once('error', onError);
        server.once('listening', onListening);
    });

    const address = server.address();
    if (!address || typeof address === 'string') {
        server.close();
        throw new Error('MCP server did not expose a TCP address.');
    }

    const close = () => new Promise<void>((resolveClosed, rejectClosed) => {
        server.close((error) => {
            if (error) {
                rejectClosed(error);
            } else {
                resolveClosed();
            }
        });
        server.closeAllConnections();
    });

    return {
        server,
        hostname,
        port: address.port,
        close,
    };
}

const scriptPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : undefined;
if (scriptPath === import.meta.url) {
    void startMcpServer()
        .then(({ hostname, port }) => {
            console.log(`MCP dev server listening on http://${hostname}:${port}`);
        })
        .catch((error: unknown) => {
            console.error('[mcp] failed to start local server:', error);
            process.exitCode = 1;
        });
}
