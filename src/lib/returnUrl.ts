/**
 * returnUrl nằm trên thanh địa chỉ nên ai cũng đặt được. Chỉ chuyển hướng khi nó là một đường dẫn
 * trong app. So chuỗi là không đủ: trình duyệt coi '\' như '/' và bỏ qua tab / xuống dòng, nên
 * phải để URL phân tích rồi so origin.
 */
export function isSafeReturnUrl(returnUrl: string, origin: string): boolean {
    if (!returnUrl.startsWith('/')) return false;

    try {
        const target = new URL(returnUrl, origin);
        // '/.//host' cùng origin nhưng path rút gọn thành '//host', dùng lại là ra trang ngoài.
        return target.origin === origin && !target.pathname.startsWith('//');
    } catch {
        return false;
    }
}
