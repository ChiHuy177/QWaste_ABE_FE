import { resolveApiErrorText } from './apiError';

const createError = (status: number, message?: string) => ({
    response: { status, data: message ? { message } : {} },
    message: `Request failed with status code ${status}`,
});

describe('resolveApiErrorText', () => {
    it('lỗi 409 hiện message của backend', () => {
        expect(resolveApiErrorText(createError(409, 'Mã đã tồn tại'))).toEqual({
            message: 'Mã đã tồn tại',
        });
    });

    it('lỗi 400 và 500 mặc định hiện message chuẩn, không lộ chữ thô của backend', () => {
        expect(resolveApiErrorText(createError(400, 'raw'))).toEqual({
            key: 'common.server.badRequest',
        });
        expect(resolveApiErrorText(createError(500, 'raw'))).toEqual({
            key: 'common.server.serverError',
        });
    });

    it('lỗi 400 hiện message của backend khi được bật', () => {
        expect(
            resolveApiErrorText(createError(400, 'Chỉ lọc ca khi xem 1 ngày'), {
                showServerMessageStatuses: [400],
            })
        ).toEqual({ message: 'Chỉ lọc ca khi xem 1 ngày' });
    });

    it('customMappings được ưu tiên trước mọi quy tắc khác', () => {
        expect(
            resolveApiErrorText(createError(409, 'raw'), { customMappings: { 409: 'custom.key' } })
        ).toEqual({ key: 'custom.key' });
    });

    it('lỗi mạng dùng fallbackKey, không có thì dùng message chung', () => {
        const networkError = new Error('Network Error');

        expect(resolveApiErrorText(networkError, { fallbackKey: 'x.failed' })).toEqual({
            key: 'x.failed',
        });
        expect(resolveApiErrorText(networkError)).toEqual({ key: 'common.server.unknown' });
    });

    it('mọi key chuẩn theo status đều có trong vi và en', () => {
        const locales = ['vi', 'en'].map((language) =>
            jest.requireActual(`@/locales/${language}/common.json`)
        );
        const readKey = (source: unknown, key: string) =>
            key
                .split('.')
                .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], source);

        [400, 401, 403, 404, 429, 500, 502, 503].forEach((status) => {
            const text = resolveApiErrorText(createError(status));
            locales.forEach((locale) =>
                expect(typeof readKey(locale, (text as { key: string }).key)).toBe('string')
            );
        });
    });
});
