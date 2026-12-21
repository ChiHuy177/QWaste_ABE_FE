import { QueryClient } from '@tanstack/react-query';
import type {
    ProductionPlanDailyMachineGroup,
    ProductionPlanListItem,
} from '@/types/ProductionPlan';
import type { RawPlanData } from '../utils/planMappers';
import { productionPlanQueryKeys } from './queryKeys';
import { syncPlanHasActiveChild } from './planCache';

const plan = (productionPlanId: string): ProductionPlanListItem => ({
    productionPlanId,
    productionPlanCode: productionPlanId.toUpperCase(),
    productionPlanName: 'Sản phẩm',
    snapshotMoldCode: 'M-01',
    plannedQuantity: 500,
    actualQuantity: 480,
    status: 'PARTIAL',
    sequence: 1,
    sequenceNo: 20,
    hasActiveChild: false,
    isDeleted: false,
});

const groups = (): ProductionPlanDailyMachineGroup[] => [
    { machineId: 'mac-1', machineCode: 'PR09', productionPlans: [plan('p1'), plan('p2')] },
];

describe('syncPlanHasActiveChild', () => {
    it('khoá nút ở bảng ngày và màn giám sát ngay từ response, không chờ tải lại', () => {
        const queryClient = new QueryClient();
        const dailyKey = productionPlanQueryKeys.daily('2026-12-21');
        const monitorKey = productionPlanQueryKeys.monitorDaily('2026-12-21');
        const weeklyKey = productionPlanQueryKeys.weekly('2026-12-21');
        const weekly: RawPlanData = { kind: 'weekly', content: [] };
        queryClient.setQueryData<RawPlanData>(dailyKey, { kind: 'daily', content: groups() });
        queryClient.setQueryData(monitorKey, groups());
        queryClient.setQueryData(weeklyKey, weekly);

        syncPlanHasActiveChild(queryClient, { productionPlanId: 'p1', hasActiveChild: true });

        const daily = queryClient.getQueryData<RawPlanData>(dailyKey);
        const monitor = queryClient.getQueryData<ProductionPlanDailyMachineGroup[]>(monitorKey);
        expect(daily?.kind === 'daily' && daily.content[0].productionPlans[0].hasActiveChild).toBe(
            true
        );
        expect(monitor?.[0].productionPlans[0].hasActiveChild).toBe(true);
        expect(monitor?.[0].productionPlans[1].hasActiveChild).toBe(false);
        expect(queryClient.getQueryData(weeklyKey)).toBe(weekly);
    });

    it('chưa có cache thì không tạo dữ liệu mới', () => {
        const queryClient = new QueryClient();

        syncPlanHasActiveChild(queryClient, { productionPlanId: 'p1', hasActiveChild: true });

        expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    });
});
