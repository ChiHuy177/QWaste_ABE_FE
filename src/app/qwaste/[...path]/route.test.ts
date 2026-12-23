/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const BACKEND = 'http://backend.local:8080';
const mockFetch = jest.fn();

let GET: typeof import('./route').GET;
let POST: typeof import('./route').POST;

const originalFetch = global.fetch;
const originalBackendUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

beforeAll(async () => {
    // route.ts đọc biến này lúc import, nên phải gán trước.
    process.env.NEXT_PUBLIC_API_BASE_URL = BACKEND;
    global.fetch = mockFetch;
    ({ GET, POST } = await import('./route'));
});

afterAll(() => {
    global.fetch = originalFetch;
    if (originalBackendUrl === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
    else process.env.NEXT_PUBLIC_API_BASE_URL = originalBackendUrl;
});

beforeEach(() => {
    mockFetch.mockReset();
    mockFetch.mockImplementation(async () => Response.json({ code: 200, result: null }));
});

// Next tách path theo '/' rồi decode từng segment trước khi đưa vào params.
const call = (handler: typeof GET, rawPath: string, init?: { method: string; body?: string }) => {
    const request = new NextRequest(`http://app.local/qwaste/${rawPath}`, {
        ...init,
        headers: { cookie: 'bff_access_token=test-token' },
    });
    const path = rawPath.split('?')[0].split('/').map(decodeURIComponent);
    return handler(request, { params: Promise.resolve({ path }) });
};

const sentUrl = () => new URL(mockFetch.mock.calls[0][0]);
const sentHeaders = () => mockFetch.mock.calls[0][1].headers;

describe('BFF proxy: request luôn thuộc origin của backend', () => {
    it.each([
        ['%5Cother.test/x', '/%5Cother.test/x'],
        ['%5C%5Cother.test/x', '/%5C%5Cother.test/x'],
        ['%2Fother.test/x', '/%2Fother.test/x'],
        ['%2F%2Fother.test/x', '/%2F%2Fother.test/x'],
        ['%09%2Fother.test/x', '/%09%2Fother.test/x'],
        ['http:%2F%2Fother.test/x', '/http%3A%2F%2Fother.test/x'],
    ])('%s vẫn đi tới backend', async (rawPath, expectedPath) => {
        await call(GET, rawPath);

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(sentUrl().origin).toBe(BACKEND);
        expect(sentUrl().pathname).toBe(expectedPath);
    });

    it('segment đầu rỗng (//other.test) -> 400 và không gửi request nào', async () => {
        const response = await call(GET, '/other.test/x');

        expect(response.status).toBe(400);
        expect(await response.json()).toMatchObject({ code: 'BFF_INVALID_PATH', source: 'bff' });
        expect(mockFetch).not.toHaveBeenCalled();
    });
});

describe('BFF proxy: request bình thường không đổi', () => {
    it('giữ nguyên path, query và gắn token', async () => {
        await call(GET, 'api/users/v1/me?page=1&search=a%20b');

        expect(sentUrl().origin).toBe(BACKEND);
        expect(sentUrl().pathname).toBe('/api/users/v1/me');
        expect(sentUrl().searchParams.get('page')).toBe('1');
        expect(sentUrl().searchParams.get('search')).toBe('a b');
        expect(sentHeaders().Authorization).toBe('Bearer test-token');
    });

    it('id có ký tự đặc biệt tới backend đúng như client đã encode', async () => {
        await call(GET, 'api/orders/PO%2F01%20%3F%23%25');

        expect(sentUrl().pathname).toBe('/api/orders/PO%2F01%20%3F%23%25');
        expect(sentUrl().search).toBe('');
        expect(sentUrl().hash).toBe('');
    });

    it('refresh vẫn được nhận ra: không gắn token cũ, token mới vào cookie httpOnly', async () => {
        mockFetch.mockResolvedValue(
            Response.json({ code: 200, result: { tokens: { accessToken: 'new-token' } } })
        );

        const response = await call(POST, 'api/authentication/v1/refresh', { method: 'POST' });

        expect(sentHeaders().Authorization).toBeUndefined();
        expect(response.headers.get('set-cookie')).toContain(
            'bff_access_token=new-token; HttpOnly'
        );
        expect(await response.json()).toEqual({ code: 200, result: {} });
    });
});
