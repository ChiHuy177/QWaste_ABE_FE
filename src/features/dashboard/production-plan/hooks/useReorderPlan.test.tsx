import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { ProductionPlanService } from '@/services/ProductionPlanService';
import { reducer } from '@/stores/ProductionPlanStore';
import type { ProductionPlanListItem, ProductionPlanStatus } from '@/types/ProductionPlan';
import { mapDailyGroups } from '../utils/planMappers';
import { productionPlanQueryKeys } from './queryKeys';
import { useReorderPlan } from './useReorderPlan';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

const mockToastError = jest.fn();
jest.mock('sonner', () => ({
    toast: { success: jest.fn(), error: (...args: unknown[]) => mockToastError(...args) },
}));

jest.mock('@/stores/hook', () => {
    const { useDispatch, useSelector } = jest.requireActual('react-redux');
    return { useAppDispatch: useDispatch, useAppSelector: useSelector };
});

jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: jest.fn() }),
}));

jest.mock('@/hooks/usePermissionCheck', () => ({
    usePermissionCheck: () => ({ checkPermission: () => true }),
}));

jest.mock('@/services/ProductionPlanService', () => ({
    ProductionPlanService: { reorderProductionPlans: jest.fn() },
}));

const service = ProductionPlanService as jest.Mocked<typeof ProductionPlanService>;

const DATE = '2026-12-22';

const plan = (
    productionPlanId: string,
    sequence: number,
    status: ProductionPlanStatus = 'PENDING',
    isDeleted = false
): ProductionPlanListItem => ({
    productionPlanId,
    productionPlanCode: productionPlanId,
    productionPlanName: productionPlanId,
    snapshotMoldCode: null,
    plannedQuantity: 100,
    actualQuantity: null,
    status,
    sequence,
    sequenceNo: null,
    hasActiveChild: false,
    isDeleted,
});

const setup = (plans: ProductionPlanListItem[]) => {
    const content = [{ machineId: 'machine-1', machineCode: 'MC-01', productionPlans: plans }];
    const machineGroups = mapDailyGroups(content, new Map(), 0);
    const queryClient = new QueryClient();
    queryClient.setQueryData(productionPlanQueryKeys.daily(DATE), { kind: 'daily', content });
    const store = configureStore({ reducer: { productionPlan: reducer } });
    const { result } = renderHook(
        () =>
            useReorderPlan({
                machineGroups,
                selectedDateFormatted: DATE,
                machineCodeById: new Map([['machine-1', 'MC-01']]),
            }),
        {
            wrapper: ({ children }: { children: React.ReactNode }) => (
                <Provider store={store}>
                    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
                </Provider>
            ),
        }
    );
    return { queryClient, result };
};

const dragAndSave = async (
    result: ReturnType<typeof setup>['result'],
    drags: [active: string, over: string][]
) => {
    drags.forEach(([active, over]) => {
        act(() => result.current.handleReorderProducts('machine-1', active, over));
    });
    await act(async () => {
        await result.current.handleSaveReorder().catch(() => undefined);
    });
};

const sentPlans = () => {
    expect(service.reorderProductionPlans).toHaveBeenCalledTimes(1);
    return service.reorderProductionPlans.mock.calls[0][0][0].machines[0].productionPlans;
};

beforeEach(() => {
    jest.clearAllMocks();
    service.reorderProductionPlans.mockResolvedValue([]);
});

describe('useReorderPlan — số thứ tự gửi lên', () => {
    it('kéo qua kế hoạch cố định: chỉ hoán vị vị trí của các kế hoạch PENDING', async () => {
        const { result } = setup([
            plan('done', 1, 'COMPLETE'),
            plan('a', 2),
            plan('running', 3, 'RUNNING'),
            plan('b', 4),
            plan('partial', 5, 'PARTIAL'),
            plan('c', 6),
        ]);

        await dragAndSave(result, [['c', 'a']]);

        expect(sentPlans()).toEqual([
            { productionPlanId: 'c', sequence: 2 },
            { productionPlanId: 'a', sequence: 4 },
            { productionPlanId: 'b', sequence: 6 },
        ]);
    });

    it('kế hoạch đã xóa mềm không chiếm vị trí và không được gửi', async () => {
        const { result } = setup([
            plan('a', 1),
            plan('deleted', 2, 'PENDING', true),
            plan('paused', 2, 'PAUSE'),
            plan('b', 3),
        ]);

        await dragAndSave(result, [['b', 'a']]);

        expect(sentPlans()).toEqual([
            { productionPlanId: 'b', sequence: 1 },
            { productionPlanId: 'a', sequence: 3 },
        ]);
    });

    it('chỉ gửi kế hoạch đổi vị trí so với ban đầu sau nhiều lần kéo', async () => {
        const { result } = setup([plan('a', 1), plan('b', 2), plan('c', 3), plan('d', 4)]);

        await dragAndSave(result, [
            ['d', 'a'],
            ['d', 'b'],
        ]);

        expect(sentPlans()).toEqual([
            { productionPlanId: 'd', sequence: 3 },
            { productionPlanId: 'c', sequence: 4 },
        ]);
    });

    it('lỗi 1221: hiện message backend và giữ thứ tự đang sắp', async () => {
        service.reorderProductionPlans.mockRejectedValue({
            response: { status: 400, data: { code: 1221, message: 'Trùng thứ tự' } },
        });
        const { result } = setup([plan('a', 1), plan('b', 2)]);

        await dragAndSave(result, [['b', 'a']]);

        expect(mockToastError).toHaveBeenCalledWith('Trùng thứ tự');
        expect(result.current.isReorderDirty).toBe(true);
    });
});

describe('useReorderPlan — làm mới sau khi lưu', () => {
    it('dùng response cho ngày đang xem, đánh dấu cũ các danh sách khác', async () => {
        const updated = {
            machineId: 'machine-1',
            machineCode: 'MC-01',
            productionPlans: [plan('b', 1), plan('a', 2)],
        };
        service.reorderProductionPlans.mockResolvedValue([
            { plannedDate: DATE, machines: [updated] },
        ]);
        const { queryClient, result } = setup([plan('a', 1), plan('b', 2)]);
        const otherKeys = [
            productionPlanQueryKeys.daily('2026-12-23'),
            productionPlanQueryKeys.weekly('2026-12-21'),
            productionPlanQueryKeys.monitorDaily(DATE),
        ];
        otherKeys.forEach((key) => queryClient.setQueryData(key, []));

        await dragAndSave(result, [['b', 'a']]);

        expect(queryClient.getQueryData(productionPlanQueryKeys.daily(DATE))).toEqual({
            kind: 'daily',
            content: [updated],
        });
        otherKeys.forEach((key) =>
            expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
        );
    });
});
