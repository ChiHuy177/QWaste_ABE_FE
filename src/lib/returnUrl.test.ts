import { isSafeReturnUrl } from './returnUrl';

const ORIGIN = 'http://app.local:3000';

describe('isSafeReturnUrl', () => {
    it.each([
        '/admin',
        '/admin/machines?page=2&search=a%20b#top',
        '/admin/orders/PO%2F01',
        '/admin?next=https://other.test',
        '/%5Cother.test',
    ])('đường dẫn trong app: %s', (url) => {
        expect(isSafeReturnUrl(url, ORIGIN)).toBe(true);
    });

    it.each([
        '',
        'admin',
        'https://other.test',
        'javascript:alert(1)',
        '//other.test',
        '/\\other.test',
        '/\\/other.test',
        '\\\\other.test',
        '/\t/other.test',
        '/\n/other.test',
        '/.//other.test',
        '/a/..//other.test',
        '//',
    ])('không phải đường dẫn trong app: %j', (url) => {
        expect(isSafeReturnUrl(url, ORIGIN)).toBe(false);
    });
});
