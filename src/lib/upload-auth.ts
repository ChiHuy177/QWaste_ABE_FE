import type { NextRequest } from 'next/server';
import { UploadThingError } from 'uploadthing/server';
import { BFF_ACCESS_TOKEN_COOKIE } from '@/lib/server-auth';

const ME_PATH = '/api/users/v1/me';

/**
 * Người dùng đang gọi route upload, do backend xác nhận: cookie có mặt chưa đủ, vì ai cũng tự
 * đặt được một cookie. Không xác nhận được thì ném UploadThingError và không file nào được nhận.
 */
export async function requireUploadUser(req: NextRequest): Promise<{ id: string }> {
    const accessToken = req.cookies.get(BFF_ACCESS_TOKEN_COOKIE)?.value;
    if (!accessToken) throw unauthorized();

    let response: Response;
    try {
        response = await fetch(new URL(ME_PATH, process.env.NEXT_PUBLIC_API_BASE_URL), {
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: 'no-store',
        });
    } catch {
        throw cannotVerify();
    }

    if (response.status === 401 || response.status === 403) throw unauthorized();
    if (!response.ok) throw cannotVerify();

    const body = await response.json().catch(() => null);
    const userId = body?.result?.userId;
    if (typeof userId !== 'string' || !userId) throw cannotVerify();

    return { id: userId };
}

// UploadThing không có mã 401; client dựa vào 403 này để làm mới phiên rồi thử lại.
const unauthorized = () => new UploadThingError({ code: 'FORBIDDEN', message: 'Unauthorized' });

const cannotVerify = () =>
    new UploadThingError({ code: 'INTERNAL_SERVER_ERROR', message: 'Cannot verify the user' });
