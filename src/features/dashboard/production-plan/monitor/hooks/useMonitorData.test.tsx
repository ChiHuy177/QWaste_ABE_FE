import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProductionPlanService } from '@/services/ProductionPlanService';
import { useProductionMonitor } from '@/hooks/useProductionMonitor';
import { productionPlanQueryKeys } from '../../hooks/queryKeys';
import { useMonitorData } from './useMonitorData';

let mockBusinessDate: string | undefined;
jest.mock('../../hooks/useCurrentBusinessDay', () => ({
    useCurrentBusinessDay: () => ({ businessDate: mockBusinessDate, isLoading: !mockBusinessDate }),
}));

jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: jest.fn() }),
}));

jest.mock('@/hooks/useProductionMonitor', () => ({
    useProductionMonitor: jest.fn(() => ({
        statusMap: new Map(),
        isConnected: true,
        lastUpdate: null,
    })),
}));

jest.mock('../../hooks/useMachineOptions', () => {
    const machineInfoMap = new Map();
    return { useMachineOptions: () => ({ machineInfoMap, isLoading: false }) };
});

jest.mock('@/services/ProductionPlanService', () => ({
    ProductionPlanService: { getDailyProductionPlans: jest.fn() },
}));

const service = ProductionPlanService as jest.Mocked<typeof ProductionPlanService>;

const DAILY_KEY = productionPlanQueryKeys.daily('2026-12-23');
const WEEKLY_KEY = productionPlanQueryKeys.weekly('2026-12-21');
const MONITOR_KEY = productionPlanQueryKeys.monitorDaily('2026-12-22');

const setup = async () => {
    mockBusinessDate = '2026-12-22';
    const queryClient = new QueryClient({
        defaultOptions: { queries: { staleTime: 60 * 1000, retry: false } },
    });
    queryClient.setQueryData(DAILY_KEY, { kind: 'daily', content: [] });
    queryClient.setQueryData(WEEKLY_KEY, { kind: 'weekly', content: [] });
    const { result } = renderHook(() => useMonitorData(), {
        wrapper: ({ children }: { children: React.ReactNode }) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
    });
    await waitFor(() => expect(queryClient.getQueryData(MONITOR_KEY)).toBeDefined());
    return { queryClient, result };
};

const getDaily = ProductionPlanService.getDailyProductionPlans as jest.Mock;
const monitor = useProductionMonitor as jest.Mock;

const renderMonitorData = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(() => useMonitorData(), { wrapper });
};

beforeEach(() => {
    jest.clearAllMocks();
    service.getDailyProductionPlans.mockResolvedValue({ content: [] } as never);
});

describe('useMonitorData — làm mới sau thao tác Dời / Chạy tiếp', () => {
    it('invalidatePlanQueries đánh dấu cũ cache ngày và tuần của trang Kế hoạch, đồng thời tải lại giám sát', async () => {
        const { queryClient, result } = await setup();

        await act(async () => {
            await result.current.invalidatePlanQueries();
        });

        expect(queryClient.getQueryState(DAILY_KEY)?.isInvalidated).toBe(true);
        expect(queryClient.getQueryState(WEEKLY_KEY)?.isInvalidated).toBe(true);
        expect(service.getDailyProductionPlans).toHaveBeenCalledTimes(2);
    });

    it('refresh chỉ tải lại dữ liệu giám sát, không đụng cache trang Kế hoạch', async () => {
        const { queryClient, result } = await setup();

        await act(async () => {
            await result.current.refresh();
        });

        expect(service.getDailyProductionPlans).toHaveBeenCalledTimes(2);
        expect(queryClient.getQueryState(DAILY_KEY)?.isInvalidated).toBe(false);
    });
});

describe('useMonitorData — ngày sản xuất', () => {
    it('chưa có ngày sản xuất thì chưa tải kế hoạch và báo đang tải', () => {
        mockBusinessDate = undefined;
        const { result } = renderMonitorData();

        expect(getDaily).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(true);
    });

    it('tải kế hoạch và lọc tin WebSocket theo businessDate, không theo ngày đồng hồ', async () => {
        jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
        jest.setSystemTime(new Date('2027-01-03T00:05:00'));
        mockBusinessDate = '2027-01-02';
        renderMonitorData();

        await waitFor(() =>
            expect(getDaily).toHaveBeenCalledWith(expect.objectContaining({ date: '2027-01-02' }))
        );
        expect(monitor).toHaveBeenLastCalledWith(
            expect.objectContaining({ dateIso: '2027-01-02' })
        );
        jest.useRealTimers();
    });

    it('sang ngày sản xuất mới thì tải lại kế hoạch của ngày mới', async () => {
        mockBusinessDate = '2027-01-02';
        const { rerender } = renderMonitorData();
        await waitFor(() => expect(getDaily).toHaveBeenCalledTimes(1));

        mockBusinessDate = '2027-01-03';
        rerender();

        await waitFor(() =>
            expect(getDaily).toHaveBeenLastCalledWith(
                expect.objectContaining({ date: '2027-01-03' })
            )
        );
        expect(monitor).toHaveBeenLastCalledWith(
            expect.objectContaining({ dateIso: '2027-01-03' })
        );
    });
});
