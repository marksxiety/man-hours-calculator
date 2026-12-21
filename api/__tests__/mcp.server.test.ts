// @vitest-environment node
import { request as httpRequest } from 'node:http';
import { connect as connectSocket } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MAX_MCP_REQUEST_BYTES, MAX_TASKS, MAX_TASK_NAME_LENGTH } from '../../src/utils/mcp';
import { startMcpServer, type McpServerHandle } from '../../scripts/mcp-server';
import { MCP_HEADERS, readMcpResponse } from './mcpRequest';

interface HttpResult {
    status: number;
    headers: Record<string, string | string[] | undefined>;
    body: Buffer;
}

const webHeaders = (headers: HttpResult['headers']): Headers => {
    const result = new Headers();
    for (const [name, value] of Object.entries(headers)) {
        if (typeof value === 'string') {
            result.set(name, value);
        } else if (value) {
            result.set(name, value.join(', '));
        }
    }
    return result;
};

let server: McpServerHandle;

const sendHttp = (
    path: string,
    method: string,
    headers: Record<string, string> = {},
    body?: string | Buffer,
): Promise<HttpResult> => new Promise((resolve, reject) => {
    const request = httpRequest({
        hostname: '127.0.0.1',
        port: server.port,
        path,
        method,
        headers,
    }, (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => resolve({
            status: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks),
        }));
    });
    request.on('error', reject);
    if (body !== undefined) {
        request.write(body);
    }
    request.end();
});

const rpcHttp = async (
    method: string,
    params: unknown = {},
    path = '/mcp',
): Promise<{ response: HttpResult; payload: Record<string, unknown> }> => {
    const response = await sendHttp(path, 'POST', MCP_HEADERS, JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params,
    }));
    const webResponse = new Response(response.body, {
        status: response.status,
        headers: webHeaders(response.headers),
    });
    return { response, payload: await readMcpResponse(webResponse) };
};

const toolCall = (name: string, args: unknown) => rpcHttp('tools/call', {
    name,
    arguments: args,
});

describe('MCP local HTTP server', () => {
    beforeAll(async () => {
        server = await startMcpServer({ port: 0 });
    });

    afterAll(async () => {
        await server.close();
    });

    it('binds to loopback and serves only the /mcp path', async () => {
        expect(server.hostname).toBe('127.0.0.1');
        const address = server.server.address();
        expect(address && typeof address !== 'string' ? address.address : undefined).toBe('127.0.0.1');

        const root = await rpcHttp('tools/list', {}, '/');
        const mcpPath = await rpcHttp('tools/list');
        expect(root.response.status).toBe(404);
        expect(mcpPath.response.status).toBe(200);
    });

    it('drains an in-flight request and makes close idempotent', async () => {
        const isolated = await startMcpServer({ port: 0 });
        try {
            const body = JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'tools/list',
                params: {},
            });
            const splitAt = Math.floor(body.length / 2);
            let request: ReturnType<typeof httpRequest> | undefined;
            const responsePromise = new Promise<HttpResult>((resolve, reject) => {
                request = httpRequest({
                    hostname: '127.0.0.1',
                    port: isolated.port,
                    path: '/mcp',
                    method: 'POST',
                    headers: {
                        ...MCP_HEADERS,
                        connection: 'close',
                        'content-length': String(Buffer.byteLength(body)),
                    },
                }, (response) => {
                    const chunks: Buffer[] = [];
                    response.on('data', (chunk: Buffer) => chunks.push(chunk));
                    response.on('end', () => resolve({
                        status: response.statusCode ?? 0,
                        headers: response.headers,
                        body: Buffer.concat(chunks),
                    }));
                });
                request.on('error', reject);
            });

            const requestStarted = new Promise<void>((resolve) => {
                isolated.server.once('request', () => resolve());
            });
            await new Promise<void>((resolve, reject) => {
                request?.write(body.slice(0, splitAt), (error) => {
                    if (error) reject(error);
                    else resolve();
                });
            });
            await requestStarted;

            const firstClose = isolated.close();
            const secondClose = isolated.close();
            expect(secondClose).toBe(firstClose);

            request?.end(body.slice(splitAt));
            const response = await responsePromise;
            await firstClose;

            expect(response.status).toBe(200);
            const payload = await readMcpResponse(new Response(response.body, {
                status: response.status,
                headers: webHeaders(response.headers),
            }));
            expect((payload.result as { tools: unknown[] }).tools).toHaveLength(5);
        } finally {
            await isolated.close().catch(() => undefined);
        }
    });

    it('returns a JSON 404 for paths outside the MCP routes', async () => {
        const response = await sendHttp('/wp-login.php', 'GET');
        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body.toString()).toBe('{"error":"Not found."}');
    });

    it.each([
        ['malformed JSON', '{not json', -32700],
        ['empty body', '', -32700],
        ['non-JSON-RPC body', '{}', -32600],
        ['wrong JSON-RPC version', JSON.stringify({ jsonrpc: '1.0', id: 1, method: 'tools/list' }), -32600],
    ])('returns a bounded JSON-RPC error for %s', async (_label, body, code) => {
        const response = await sendHttp('/mcp', 'POST', MCP_HEADERS, body);
        const payload = JSON.parse(response.body.toString()) as {
            error?: { code: number; message: string };
        };

        expect(response.status).toBeGreaterThanOrEqual(400);
        expect(response.status).toBeLessThan(500);
        expect(response.headers['content-type']).toContain('application/json');
        expect(payload.error?.code).toBe(code);
        expect(payload.error?.message).not.toContain(' at ');
        expect(response.body.toString()).not.toContain('node_modules');
    });

    it('returns a parse error for invalid UTF-8 bytes', async () => {
        const response = await sendHttp('/mcp', 'POST', MCP_HEADERS, Buffer.from([0x7b, 0xff, 0xfe, 0x7d]));
        const payload = JSON.parse(response.body.toString()) as {
            error?: { code: number; message: string };
        };

        expect(response.status).toBe(400);
        expect(payload.error?.code).toBe(-32700);
        expect(payload.error?.message).toContain('Parse error');
    });

    it('rejects missing content type and Accept headers explicitly', async () => {
        const noContentType = await sendHttp('/mcp', 'POST', {
            accept: 'application/json, text/event-stream',
        }, JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }));
        const noAccept = await sendHttp('/mcp', 'POST', {
            'content-type': 'application/json',
        }, JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }));

        expect(noContentType.status).toBe(415);
        expect(JSON.parse(noContentType.body.toString()).error.code).toBe(-32000);
        expect(noAccept.status).toBe(406);
        expect(JSON.parse(noAccept.body.toString()).error.code).toBe(-32000);
    });

    it('rejects unsupported methods and returns the Allow header', async () => {
        for (const method of ['GET', 'PUT', 'DELETE']) {
            const response = await sendHttp('/mcp', method, MCP_HEADERS);
            expect(response.status).toBe(405);
            expect(response.headers.allow).toContain('POST');
            expect(JSON.parse(response.body.toString()).error).toBeDefined();
        }
    });

    it('returns protocol errors for malformed calls without a stack trace', async () => {
        const missingParams = await rpcHttp('tools/call');
        const unknownTool = await rpcHttp('tools/call', { name: 'missing', arguments: {} });
        const unknownMethod = await rpcHttp('no_such_method');

        expect(missingParams.payload.error).toBeDefined();
        expect(unknownTool.payload.error).toEqual(expect.objectContaining({ code: -32602 }));
        expect(unknownMethod.payload.error).toEqual(expect.objectContaining({ code: -32601 }));
        for (const payload of [missingParams.payload, unknownTool.payload, unknownMethod.payload]) {
            expect(JSON.stringify(payload)).not.toContain(' at ');
            expect(JSON.stringify(payload)).not.toContain('node_modules');
        }
    });

    it('enforces the application body limit for declared and streamed bodies', async () => {
        const valid = await rpcHttp('tools/list');
        expect(valid.response.status).toBe(200);

        const normalBody = JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'tools/list',
            params: {},
        });
        const justBelowLimit = normalBody + ' '.repeat(
            MAX_MCP_REQUEST_BYTES - Buffer.byteLength(normalBody) - 1,
        );
        expect(Buffer.byteLength(justBelowLimit)).toBe(MAX_MCP_REQUEST_BYTES - 1);
        expect((await sendHttp('/mcp', 'POST', MCP_HEADERS, justBelowLimit)).status).toBe(200);

        const oversizedContent = 'x'.repeat(MAX_MCP_REQUEST_BYTES + 1);
        const declaredOverLimit = await sendHttp('/mcp', 'POST', {
            ...MCP_HEADERS,
            'content-length': String(Buffer.byteLength(oversizedContent)),
        }, oversizedContent);
        const streamedOverLimit = await sendHttp('/mcp', 'POST', MCP_HEADERS, oversizedContent);

        for (const response of [declaredOverLimit, streamedOverLimit]) {
            expect(response.status).toBe(413);
            expect(response.headers['content-type']).toContain('application/json');
            expect(JSON.parse(response.body.toString()).error.message).toContain('Payload Too Large');
        }

        expect((await rpcHttp('tools/list')).response.status).toBe(200);
    });

    it('rejects excessive estimates, task counts, and names before calculation', async () => {
        const hugeNumber = await toolCall('estimate_task', {
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 1e308,
        });
        const tasks = Array.from({ length: MAX_TASKS + 1 }, () => ({
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
        }));
        const tooManyTasks = await toolCall('estimate_project', { tasks });
        const tooLongName = await toolCall('estimate_project', {
            tasks: [{
                name: 'x'.repeat(MAX_TASK_NAME_LENGTH + 1),
                optimistic: 1,
                mostLikely: 2,
                pessimistic: 3,
            }],
        });

        for (const { payload } of [hugeNumber, tooManyTasks, tooLongName]) {
            const result = payload.result as Record<string, unknown>;
            expect(result.isError).toBe(true);
            expect(result.structuredContent).toBeUndefined();
            expect(JSON.stringify(result)).not.toContain('Output validation error');
            expect(JSON.stringify(result)).not.toContain('Infinity');
        }
    });

    it('safely round-trips hostile task names and ignores prototype keys', async () => {
        const hostileName = '<script>alert(1)</script>\r\nX-Injected: yes';
        const hostile = await toolCall('estimate_project', {
            tasks: [{
                name: hostileName,
                optimistic: 1,
                mostLikely: 2,
                pessimistic: 3,
            }],
        });
        const hostileResult = hostile.payload.result as {
            structuredContent: { tasks: Array<{ name: string }> };
        };
        expect(hostileResult.structuredContent.tasks[0]?.name).toBe(hostileName);
        expect(hostile.response.headers['x-injected']).toBeUndefined();
        expect(hostile.response.headers['content-type']).toContain('text/event-stream');
        expect(hostile.response.headers['access-control-allow-origin']).not.toBe('*');

        const protoRequest = JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'tools/call',
            params: {
                name: 'estimate_task',
                arguments: {
                    optimistic: 1,
                    mostLikely: 2,
                    pessimistic: 3,
                    ...JSON.parse('{"__proto__":{"polluted":true}}'),
                },
            },
        });
        const rawProtoResponse = await sendHttp('/mcp', 'POST', MCP_HEADERS, protoRequest);
        const protoPayload = await readMcpResponse(new Response(rawProtoResponse.body, {
            status: rawProtoResponse.status,
            headers: webHeaders(rawProtoResponse.headers),
        }));
        expect(protoRequest).toContain('__proto__');
        expect(rawProtoResponse.status).toBe(200);
        expect(protoPayload.result).toBeDefined();
        expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
    });

    it('handles deeply nested unknown input and remains available', async () => {
        let nested: unknown = {};
        for (let depth = 0; depth < 1_000; depth += 1) {
            nested = { child: nested };
        }
        const response = await toolCall('estimate_task', {
            optimistic: 1,
            mostLikely: 2,
            pessimistic: 3,
            unknown: nested,
        });

        expect(response.response.status).toBe(200);
        expect((response.payload.result as Record<string, unknown>).isError).toBeUndefined();
        expect((await rpcHttp('tools/list')).response.status).toBe(200);
    });

    it('serves concurrent stateless calls independently', async () => {
        const results = await Promise.all(
            Array.from({ length: 25 }, (_, index) => toolCall('estimate_task', {
                optimistic: index,
                mostLikely: index + 1,
                pessimistic: index + 2,
            })),
        );

        for (const [index, call] of results.entries()) {
            expect(call.response.status).toBe(200);
            expect((call.payload.result as Record<string, unknown>).isError).toBeUndefined();
            expect((call.payload.result as { structuredContent: { expectedTime: number } })
                .structuredContent.expectedTime).toBe(index + 1);
        }
    });

    it('keeps serving after malformed raw HTTP and client disconnects', async () => {
        const malformed = await new Promise<string>((resolve) => {
            const socket = connectSocket(server.port, '127.0.0.1');
            let response = '';
            const finish = () => {
                socket.destroy();
                resolve(response);
            };
            socket.setTimeout(1_500, finish);
            socket.on('error', finish);
            socket.on('close', finish);
            socket.on('data', (chunk) => {
                response += chunk.toString();
            });
            socket.on('connect', () => {
                socket.write('NOT_HTTP /mcp HTTP/1.1\r\nHost: localhost\r\n\r\n');
            });
        });
        expect(malformed === '' || /HTTP\/1\.[01] (400|431)/.test(malformed)).toBe(true);

        const oversizedHeader = await new Promise<string>((resolve) => {
            const socket = connectSocket(server.port, '127.0.0.1');
            let response = '';
            const finish = () => {
                socket.destroy();
                resolve(response);
            };
            socket.setTimeout(1_500, finish);
            socket.on('error', finish);
            socket.on('close', finish);
            socket.on('data', (chunk) => {
                response += chunk.toString();
            });
            socket.on('connect', () => {
                socket.write(
                    'GET /mcp HTTP/1.1\r\nHost: localhost\r\n' +
                    `X-Oversized: ${'x'.repeat(20 * 1024)}\r\n\r\n`,
                );
            });
        });
        expect(oversizedHeader === '' || /HTTP\/1\.[01] (400|431)/.test(oversizedHeader)).toBe(true);

        await new Promise<void>((resolve) => {
            const socket = connectSocket(server.port, '127.0.0.1');
            socket.on('error', () => resolve());
            socket.on('close', () => resolve());
            socket.on('connect', () => {
                socket.write(
                    'POST /mcp HTTP/1.1\r\nHost: localhost\r\n' +
                    'Content-Type: application/json\r\nContent-Length: 100\r\n\r\n{',
                );
                socket.destroy();
                resolve();
            });
        });

        expect((await rpcHttp('tools/list')).response.status).toBe(200);
    });
});
