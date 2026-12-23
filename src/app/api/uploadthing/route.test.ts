/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const BACKEND = 'http://backend.local:8080';
const mockFetch = jest.fn();
const originalEnv = process.env;
const originalFetch = global.fetch;

let POST: typeof import('./route').POST;

beforeAll(async () => {
    process.env = {
        ...originalEnv,
        NEXT_PUBLIC_API_BASE_URL: BACKEND,
        UPLOADTHING_TOKEN: Buffer.from(
            JSON.stringify({ apiKey: 'sk_test_x', appId: 'app', regions: ['sea1'] })
        ).toString('base64'),
    };
    global.fetch = mockFetch;
    ({ POST } = await import('./route'));
});

afterAll(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
});

let meResponse: () => Response | Promise<Response>;

beforeEach(() => {
    mockFetch.mockReset();
    meResponse = () => Response.json({ code: 200, result: { userId: 'user-1' } });
    mockFetch.mockImplementation(async (input: string | URL) =>
        String(input).startsWith(BACKEND) ? meResponse() : Response.json({ ok: true })
    );
});

const requestUpload = (cookie?: string) =>
    POST(
        new NextRequest('http://app.local/api/uploadthing?slug=imageUploader&actionType=upload', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-uploadthing-package': '@uploadthing/react',
                'x-uploadthing-version': '7.7.4',
                ...(cookie ? { cookie } : {}),
            },
            body: JSON.stringify({
                files: [{ name: 'a.png', size: 10, type: 'image/png', lastModified: 0 }],
            }),
        })
    );

const calledUrls = () => mockFetch.mock.calls.map(([input]) => String(input));

describe('POST /api/uploadthing: chỉ người đã đăng nhập mới được upload', () => {
    it('không có cookie -> 403, không gọi ra ngoài', async () => {
        const response = await requestUpload();

        expect(response.status).toBe(403);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it.each([401, 403])(
        'backend từ chối token (%i) -> 403, không gọi UploadThing',
        async (status) => {
            meResponse = () => Response.json({ code: 2 }, { status });

            const response = await requestUpload('bff_access_token=forged');

            expect(response.status).toBe(403);
            expect(calledUrls()).toEqual([`${BACKEND}/api/users/v1/me`]);
        }
    );

    it.each([
        ['backend lỗi 500', () => Response.json({}, { status: 500 })],
        ['backend không kết nối được', () => Promise.reject(new Error('down'))],
        ['body không phải JSON', () => new Response('<html>')],
        ['body thiếu userId', () => Response.json({ code: 200, result: {} })],
    ])('%s -> 500, không cho upload', async (_name, me) => {
        meResponse = me;

        const response = await requestUpload('bff_access_token=token');

        expect(response.status).toBe(500);
        expect(calledUrls()).toEqual([`${BACKEND}/api/users/v1/me`]);
    });

    it('token hợp lệ -> nhận URL upload', async () => {
        const response = await requestUpload('bff_access_token=good');

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual([
            expect.objectContaining({ name: 'a.png', url: expect.stringContaining('https://') }),
        ]);
        expect(mockFetch.mock.calls[0][1].headers.Authorization).toBe('Bearer good');
    });
});
