import { UserService } from '@/services/UserService';

/**
 * fetch của UploadThing không đi qua apiClient nên không tự làm mới phiên. Access token hết hạn
 * thì route upload trả 403: gọi /me qua apiClient (tự refresh khi gặp 401) rồi thử lại một lần.
 */
export const uploadFetch: typeof fetch = async (input, init) => {
    const response = await fetch(input, init);
    if (response.status !== 403) return response;

    try {
        await UserService.getMe();
    } catch {
        // Hết phiên thật: apiClient đã báo sessionExpired.
        return response;
    }
    return fetch(input, init);
};
