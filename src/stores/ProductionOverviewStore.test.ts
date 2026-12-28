import { configureStore } from '@reduxjs/toolkit';
import { productionOverviewActions, reducer } from './ProductionOverviewStore';
import { AppDispatch } from './configureStore';

const mockGetOverviewKpis = jest.fn();

jest.mock('@/services', () => ({
    SpaceService: {},
    IndustryFilterService: {},
    DashboardService: {
        getOverviewKpis: (params: unknown) => mockGetOverviewKpis(params),
        getDashboardCharts: () => Promise.resolve(null),
    },
}));

jest.mock('@/components/shared/filters/TimeFilterPopover', () => ({}));

const loadOee = async (totalEfficiencyPercentage: number | null) => {
    mockGetOverviewKpis.mockResolvedValue({
        efficiency: { totalEfficiencyPercentage },
    });
    const store = configureStore({ reducer: { productionOverview: reducer } });
    const dispatch = store.dispatch as unknown as AppDispatch;
    await dispatch(
        productionOverviewActions.fetchDashboardData(false, { factoryId: 1, periodId: 1 })
    );
    return store.getState().productionOverview.liveKpiData?.oee;
};

describe('ProductionOverviewStore - hiệu suất', () => {
    it('giữ null khi BE không có hiệu suất', async () => {
        expect(await loadOee(null)).toMatchObject({
            current: null,
            noPlannedWorkingTime: true,
        });
    });

    it('giữ số 0 thật và làm tròn 1 chữ số', async () => {
        expect(await loadOee(0)).toMatchObject({ current: 0, noPlannedWorkingTime: false });
        expect(await loadOee(88.26)).toMatchObject({ current: 88.3 });
    });
});

describe('ProductionOverviewStore - thời gian dừng máy', () => {
    it('đưa số sự cố của xưởng vào KPI', async () => {
        mockGetOverviewKpis.mockResolvedValue({
            downtime: {
                totalDowntimeSeconds: 5520,
                plannedDowntimeSeconds: 5520,
                unplannedDowntimeSeconds: 0,
                incidentCount: 3,
            },
        });
        const store = configureStore({ reducer: { productionOverview: reducer } });
        const dispatch = store.dispatch as unknown as AppDispatch;
        await dispatch(
            productionOverviewActions.fetchDashboardData(false, { factoryId: 1, periodId: 1 })
        );

        expect(store.getState().productionOverview.liveKpiData).toMatchObject({
            incidentCount: 3,
            downtimeMinutes: { current: 92 },
        });
    });
});
