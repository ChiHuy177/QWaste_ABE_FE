import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UtilsService } from '@/services/UtilsService';
import { CLOCK_SKEW_RETRY_MS, useCurrentBusinessDay } from './useCurrentBusinessDay';

const mockHandleError = jest.fn();
jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: mockHandleError }),
}));

jest.mock('@/services/UtilsService', () => ({
    UtilsService: { getCurrentBusinessDay: jest.fn() },
}));

const getCurrent = UtilsService.getCurrentBusinessDay as jest.Mock;

const NOW = new Date('2027-01-03T00:05:00');

const day = (businessDate: string, endTime: string) => ({
    businessDate,
    startTime: `${businessDate}T06:00:00`,
    endTime,
});

const renderBusinessDay = (
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
) => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(() => useCurrentBusinessDay(), { wrapper });
};

const advance = async (ms: number) => {
    await act(async () => {
        jest.advanceTimersByTime(ms);
    });
};

beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    getCurrent.mockReset();
    mockHandleError.mockReset();
});

afterEach(() => {
    jest.useRealTimers();
});

describe('useCurrentBusinessDay', () => {
    it('sau 00:00 vẫn trả ngày sản xuất hôm trước khi ca đêm chưa hết', async () => {
        getCurrent.mockResolvedValue(day('2027-01-02', '2027-01-03T06:00:00'));
        const { result } = renderBusinessDay();

        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-02'));
        expect(getCurrent).toHaveBeenCalledTimes(1);
    });

    it('tới endTime thì gọi lại và chuyển sang ngày sản xuất mới', async () => {
        getCurrent
            .mockResolvedValueOnce(day('2027-01-02', '2027-01-03T06:00:00'))
            .mockResolvedValueOnce(day('2027-01-03', '2027-01-04T06:00:00'));
        const { result } = renderBusinessDay();
        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-02'));

        const untilEnd = new Date('2027-01-03T06:00:00').getTime() - Date.now();
        await advance(untilEnd - 1);
        expect(getCurrent).toHaveBeenCalledTimes(1);

        await advance(1);
        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-03'));
        expect(getCurrent).toHaveBeenCalledTimes(2);
    });

    it('đồng hồ máy lệch: server vẫn trả ngày cũ với endTime đã qua thì chờ 30 giây mới gọi lại', async () => {
        jest.setSystemTime(new Date('2027-01-03T06:00:05'));
        getCurrent
            .mockResolvedValueOnce(day('2027-01-02', '2027-01-03T06:00:00'))
            .mockResolvedValueOnce(day('2027-01-03', '2027-01-04T06:00:00'));
        const { result } = renderBusinessDay();
        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-02'));

        await advance(CLOCK_SKEW_RETRY_MS - 1);
        expect(getCurrent).toHaveBeenCalledTimes(1);

        await advance(1);
        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-03'));
        expect(getCurrent).toHaveBeenCalledTimes(2);
    });

    it('đồng hồ lệch kéo dài: mỗi lần nhận lại ngày cũ chỉ gọi lại sau 30 giây, không gọi liên tục', async () => {
        jest.setSystemTime(new Date('2027-01-03T06:00:05'));
        getCurrent.mockResolvedValue(day('2027-01-02', '2027-01-03T06:00:00'));
        const { result } = renderBusinessDay();
        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-02'));
        expect(getCurrent).toHaveBeenCalledTimes(1);

        await advance(CLOCK_SKEW_RETRY_MS);
        await waitFor(() => expect(getCurrent).toHaveBeenCalledTimes(2));

        await advance(CLOCK_SKEW_RETRY_MS - 1);
        expect(getCurrent).toHaveBeenCalledTimes(2);

        await advance(1);
        await waitFor(() => expect(getCurrent).toHaveBeenCalledTimes(3));
    });

    it('tab hiện lại thì gọi lại và cập nhật nếu đã sang ngày mới', async () => {
        getCurrent
            .mockResolvedValueOnce(day('2027-01-02', '2027-01-03T06:00:00'))
            .mockResolvedValueOnce(day('2027-01-03', '2027-01-04T06:00:00'));
        const { result } = renderBusinessDay();
        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-02'));

        const visibility = jest.spyOn(document, 'visibilityState', 'get');
        visibility.mockReturnValue('hidden');
        act(() => {
            document.dispatchEvent(new Event('visibilitychange'));
        });
        expect(getCurrent).toHaveBeenCalledTimes(1);

        visibility.mockReturnValue('visible');
        act(() => {
            document.dispatchEvent(new Event('visibilitychange'));
        });
        await waitFor(() => expect(result.current.businessDate).toBe('2027-01-03'));
        visibility.mockRestore();
    });

    it('rời trang rồi mở lại thì gọi lại dù cache còn', async () => {
        getCurrent
            .mockResolvedValueOnce(day('2027-01-02', '2027-01-03T06:00:00'))
            .mockResolvedValueOnce(day('2027-01-03', '2027-01-04T06:00:00'));
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const first = renderBusinessDay(queryClient);
        await waitFor(() => expect(first.result.current.businessDate).toBe('2027-01-02'));
        first.unmount();

        const second = renderBusinessDay(queryClient);
        await waitFor(() => expect(second.result.current.businessDate).toBe('2027-01-03'));
        expect(getCurrent).toHaveBeenCalledTimes(2);
    });

    it('lỗi cấu hình 913 / 901 (404) hiện message của backend', async () => {
        const error = new Error('WORK_CALENDAR_NOT_FOUND');
        getCurrent.mockRejectedValue(error);
        renderBusinessDay();

        await waitFor(() =>
            expect(mockHandleError).toHaveBeenCalledWith(error, {
                fallbackKey: 'productionPlan.monitor.businessDayError',
                showServerMessageStatuses: [404],
            })
        );
    });
});
