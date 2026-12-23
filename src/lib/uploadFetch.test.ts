import { UserService } from '@/services/UserService';
import { uploadFetch } from './uploadFetch';

jest.mock('@/services/UserService', () => ({ UserService: { getMe: jest.fn() } }));

const mockGetMe = UserService.getMe as jest.Mock;
const mockFetch = jest.fn();
const originalFetch = global.fetch;

beforeAll(() => {
    global.fetch = mockFetch;
});

afterAll(() => {
    global.fetch = originalFetch;
});

beforeEach(() => {
    mockFetch.mockReset();
    mockGetMe.mockReset();
});

describe('uploadFetch', () => {
    it('không phải 403 -> trả luôn, không gọi /me', async () => {
        mockFetch.mockResolvedValue({ status: 200 });

        expect(await uploadFetch('/api/uploadthing')).toEqual({ status: 200 });
        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockGetMe).not.toHaveBeenCalled();
    });

    it('403 vì token hết hạn -> làm mới phiên rồi gửi lại đúng request', async () => {
        const init = { method: 'POST', body: '{}' };
        mockFetch.mockResolvedValueOnce({ status: 403 }).mockResolvedValueOnce({ status: 200 });
        mockGetMe.mockResolvedValue({});

        expect(await uploadFetch('/api/uploadthing', init)).toEqual({ status: 200 });
        expect(mockFetch.mock.calls).toEqual([
            ['/api/uploadthing', init],
            ['/api/uploadthing', init],
        ]);
    });

    it('phiên hết hẳn -> trả 403, không thử lại', async () => {
        mockFetch.mockResolvedValue({ status: 403 });
        mockGetMe.mockRejectedValue(new Error('401'));

        expect(await uploadFetch('/api/uploadthing')).toEqual({ status: 403 });
        expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('vẫn 403 sau khi làm mới -> chỉ thử lại một lần', async () => {
        mockFetch.mockResolvedValue({ status: 403 });
        mockGetMe.mockResolvedValue({});

        expect(await uploadFetch('/api/uploadthing')).toEqual({ status: 403 });
        expect(mockFetch).toHaveBeenCalledTimes(2);
    });
});
