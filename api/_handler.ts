import { createMcpHandler } from 'mcp-handler';
import { MAX_MCP_REQUEST_BYTES } from '../src/utils/mcp/index.js';

export type McpToolSetup = Parameters<typeof createMcpHandler>[0];

const EXPECTED_CLIENT_ERROR_PATTERNS = [
    /^Rejected inbound request \(/,
    /^Unsupported Media Type:/,
    /^Not Acceptable:/,
    /^Bad Request:/,
    /^Parse error:/,
    /^Payload Too Large:/,
];

const isExpectedClientError = (error: unknown): boolean => {
    const message = error instanceof Error
        ? error.message
        : typeof error === 'string'
            ? error
            : '';
    return EXPECTED_CLIENT_ERROR_PATTERNS.some((pattern) => pattern.test(message));
};

const requestTooLargeResponse = () => Response.json({
    jsonrpc: '2.0',
    error: {
        code: -32000,
        message: `Payload Too Large: MCP requests must not exceed ${MAX_MCP_REQUEST_BYTES} bytes.`,
    },
    id: null,
}, { status: 413 });

const bodyReadErrorResponse = () => Response.json({
    jsonrpc: '2.0',
    error: {
        code: -32700,
        message: 'Parse error: unable to read request body.',
    },
    id: null,
}, { status: 400 });

const readBoundedBody = async (request: Request): Promise<Uint8Array | Response> => {
    const declaredLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_MCP_REQUEST_BYTES) {
        return requestTooLargeResponse();
    }

    if (!request.body) {
        return new Uint8Array();
    }

    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                break;
            }

            totalBytes += value.byteLength;
            if (totalBytes > MAX_MCP_REQUEST_BYTES) {
                void reader.cancel().catch(() => undefined);
                return requestTooLargeResponse();
            }
            chunks.push(value);
        }
    } catch {
        return bodyReadErrorResponse();
    } finally {
        reader.releaseLock();
    }

    const body = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
        body.set(chunk, offset);
        offset += chunk.byteLength;
    }

    return body;
};

export const createMcpEndpoint = (registerTools: McpToolSetup) => {
    const mcpHandler = createMcpHandler(registerTools, {
        onEvent: (event) => {
            if (event.type === 'ERROR' && !isExpectedClientError(event.error)) {
                console.error('[mcp] handler error:', event.source, event.error);
            }
        },
    });

    const handler = async (request: Request): Promise<Response> => {
        if (request.method.toUpperCase() !== 'POST') {
            return mcpHandler(request);
        }

        const body = await readBoundedBody(request);
        if (body instanceof Response) {
            return body;
        }

        const headers = new Headers(request.headers);
        headers.delete('content-length');
        const boundedRequest = new Request(request.url, {
            method: request.method,
            headers,
            body,
            signal: request.signal,
        });

        return mcpHandler(boundedRequest);
    };

    return { fetch: handler };
};
