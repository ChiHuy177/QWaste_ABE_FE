import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { ProductionPlanService } from '@/services/ProductionPlanService';
import { productionPlanActions, reducer } from '@/stores/ProductionPlanStore';
import { useProductionPlanData } from './useProductionPlanData';

let mockBusinessDay: { businessDate?: string; isLoading: boolean };
jest.mock('./useCurrentBusinessDay', () => ({
    useCurrentBusinessDay: () => mockBusinessDay,
}));

jest.mock('./useMachineOptions', () => {
    const machineInfoMap = new Map();
    return { useMachineOptions: () => ({ machineInfoMap, isLoading: false }) };
});

jest.mock('@/services/ProductionPlanService', () => ({
    ProductionPlanService: {
        getDailyProductionPlans: jest.fn(),
        getWeeklyProductionPlans: jest.fn(),
        getProductionPlanById: jest.fn(),
    },
}));

const getDaily = ProductionPlanService.getDailyProductionPlans as jest.Mock;
const getWeekly = ProductionPlanService.getWeeklyProductionPlans as jest.Mock;

const setup = () => {
    const store = configureStore({ reducer: { productionPlan: reducer } });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <Provider store={store}>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </Provider>
    );
    return { store, ...renderHook(() => useProductionPlanData(), { wrapper }) };
};

const shownDate = (result: { current: ReturnType<typeof useProductionPlanData> }) =>
    result.current.selectedDate.format('YYYY-MM-DD');

beforeEach(() => {
    jest.clearAllMocks();
    getDaily.mockResolvedValue({ content: [] });
    getWeekly.mockResolvedValue({ content: [] });
    mockBusinessDay = { businessDate: '2027-01-03', isLoading: false };
});

describe('useProductionPlanData — ngày sản xuất', () => {
    it('đang chờ ngày sản xuất thì chưa tải kế hoạch', () => {
        mockBusinessDay = { isLoading: true };
        const { result } = setup();

        expect(getDaily).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(true);
    });

    it('chưa chọn ngày thì mở theo ngày sản xuất', async () => {
        const { result } = setup();

        await waitFor(() =>
            expect(getDaily).toHaveBeenCalledWith(expect.objectContaining({ date: '2027-01-03' }))
        );
        expect(getDaily).toHaveBeenCalledTimes(1);
        expect(shownDate(result)).toBe('2027-01-03');
    });

    it('lịch tuần lấy tuần và cột hôm nay theo ngày sản xuất', async () => {
        const { store, result } = setup();
        act(() => {
            store.dispatch(productionPlanActions.setActiveView('weekly'));
        });

        await waitFor(() =>
            expect(getWeekly).toHaveBeenCalledWith(
                expect.objectContaining({ startDate: '2026-12-28', endDate: '2027-01-03' })
            )
        );
        expect(result.current.todayIndex).toBe(6);
    });

    it('sang ngày sản xuất mới thì chuyển ngày nếu người dùng chưa chọn', async () => {
        const { result, rerender } = setup();
        mockBusinessDay = { businessDate: '2027-01-04', isLoading: false };
        rerender();

        await waitFor(() =>
            expect(getDaily).toHaveBeenLastCalledWith(
                expect.objectContaining({ date: '2027-01-04' })
            )
        );
        expect(shownDate(result)).toBe('2027-01-04');
    });

    it('ngày người dùng tự chọn được giữ nguyên khi sang ngày sản xuất mới', () => {
        const { result, rerender } = setup();
        act(() => result.current.setSelectedDate(dayjs('2027-01-10')));
        mockBusinessDay = { businessDate: '2027-01-04', isLoading: false };
        rerender();

        expect(shownDate(result)).toBe('2027-01-10');
    });

    it('đang sắp xếp chưa lưu thì chưa chuyển ngày, bỏ sắp xếp xong mới chuyển', () => {
        const { store, result, rerender } = setup();
        act(() => {
            store.dispatch(productionPlanActions.markMachineDirty('machine-1'));
        });
        mockBusinessDay = { businessDate: '2027-01-04', isLoading: false };
        rerender();
        expect(shownDate(result)).toBe('2027-01-03');

        act(() => {
            store.dispatch(productionPlanActions.clearDirtyMachines());
        });
        expect(shownDate(result)).toBe('2027-01-04');
    });

    it('API ngày sản xuất lỗi thì dùng ngày theo đồng hồ như trước', async () => {
        mockBusinessDay = { isLoading: false };
        setup();

        await waitFor(() =>
            expect(getDaily).toHaveBeenCalledWith(
                expect.objectContaining({ date: dayjs().format('YYYY-MM-DD') })
            )
        );
    });
});
