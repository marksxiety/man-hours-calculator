export type McpFetch = (request: Request) => Promise<Response>;

export const MCP_HEADERS = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
};

export async function postMcp(
    fetchHandler: McpFetch,
    body: unknown,
    headers: Record<string, string> = MCP_HEADERS,
): Promise<Response> {
    const requestBody = typeof body === 'string' ? body : JSON.stringify(body);
    return fetchHandler(new Request('http://localhost/api/mcp', {
        method: 'POST',
        headers,
        body: requestBody,
    }));
}

export async function readMcpResponse(response: Response): Promise<Record<string, unknown>> {
    const text = await response.text();
    if (response.headers.get('content-type')?.includes('text/event-stream')) {
        const data = text
            .split(/\r?\n/)
            .find((line) => line.startsWith('data: '));
        if (!data) {
            throw new Error(`MCP SSE response did not contain data: ${text.slice(0, 300)}`);
        }
        return JSON.parse(data.slice('data: '.length)) as Record<string, unknown>;
    }

    return JSON.parse(text) as Record<string, unknown>;
}

export async function rpc(
    fetchHandler: McpFetch,
    method: string,
    params: unknown = {},
): Promise<{ response: Response; payload: Record<string, unknown> }> {
    const response = await postMcp(fetchHandler, {
        jsonrpc: '2.0',
        id: 1,
        method,
        params,
    });
    return { response, payload: await readMcpResponse(response) };
}

export async function callTool(
    fetchHandler: McpFetch,
    name: string,
    args: unknown,
): Promise<{ response: Response; payload: Record<string, unknown>; result: Record<string, unknown> }> {
    const { response, payload } = await rpc(fetchHandler, 'tools/call', {
        name,
        arguments: args,
    });
    return {
        response,
        payload,
        result: payload.result as Record<string, unknown>,
    };
}
