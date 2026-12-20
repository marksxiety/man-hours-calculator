// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

const captured = vi.hoisted(() => ({
    options: null as null | { onEvent?: (event: unknown) => void },
}));

vi.mock('mcp-handler', () => ({
    createMcpHandler: (_initialize: unknown, options?: { onEvent?: (event: unknown) => void }) => {
        captured.options = options ?? null;
        return async () => Response.json({ ok: true });
    },
}));

import '../mcp';

describe('api/mcp handler event logging', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('logs handler ERROR events but ignores request lifecycle events', () => {
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const failure = new Error('registration failed');
        const onEvent = captured.options?.onEvent;

        expect(onEvent).toEqual(expect.any(Function));
        onEvent?.({
            type: 'ERROR',
            source: 'system',
            error: failure,
            severity: 'error',
            timestamp: Date.now(),
        });
        onEvent?.({
            type: 'REQUEST_RECEIVED',
            method: 'tools/list',
            status: 'success',
            timestamp: Date.now(),
        });

        expect(errorLog).toHaveBeenCalledOnce();
        expect(errorLog).toHaveBeenCalledWith('[mcp] handler error:', 'system', failure);
    });

    it.each([
        new Error('Rejected inbound request (invalid-json-rpc-body): Bad Request: the request body is not a valid JSON-RPC message'),
        new Error('Unsupported Media Type: Content-Type must be application/json'),
        new Error('Not Acceptable: Client must accept both application/json and text/event-stream'),
        new Error('Bad Request: invalid request'),
        new Error('Parse error: Invalid JSON'),
        new Error('Payload Too Large: request body exceeds limit'),
        'Unsupported Media Type: Content-Type must be application/json',
    ])('does not log expected client rejection: %s', (error) => {
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const onEvent = captured.options?.onEvent;

        onEvent?.({
            type: 'ERROR',
            source: 'request',
            error,
            severity: 'error',
            timestamp: Date.now(),
        });

        expect(errorLog).not.toHaveBeenCalled();
    });
});
