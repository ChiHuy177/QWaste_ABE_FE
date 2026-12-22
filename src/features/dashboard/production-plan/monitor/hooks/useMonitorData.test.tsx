import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { ProductionPlanService } from '@/services/ProductionPlanService';
import { productionPlanQueryKeys } from '../../hooks/queryKeys';
import { useMonitorData } from './useMonitorData';

jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: jest.fn() }),
}));

jest.mock('@/hooks/useProductionMonitor', () => ({
    useProductionMonitor: () => ({ statusMap: new Map(), isConnected: true, lastUpdate: null }),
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
const MONITOR_KEY = productionPlanQueryKeys.monitorDaily(dayjs().format('YYYY-MM-DD'));

const setup = async () => {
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
