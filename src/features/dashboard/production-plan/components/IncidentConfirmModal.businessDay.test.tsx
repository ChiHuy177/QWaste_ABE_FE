import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Dayjs } from 'dayjs';
import IncidentConfirmModal from './IncidentConfirmModal';
import { ProductionPlanService } from '@/services/ProductionPlanService';
import type { MonitorRowVM } from './types';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: jest.fn() }),
}));

jest.mock('@/hooks/usePermissionCheck', () => ({
    usePermissionCheck: () => ({ can: () => true }),
}));

jest.mock('../hooks/useCompatibleMachines', () => ({
    useCompatibleMachines: () => ({ machines: [], isLoading: false }),
}));
jest.mock('../hooks/useMachineOptions', () => ({
    useMachineOptions: () => ({ machineInfoMap: new Map() }),
}));
jest.mock('../hooks/useWeeklyMachineGrid', () => ({
    useWeeklyMachineGrid: () => ({ weeklyGroups: [], isLoading: false }),
}));

const mockPickerProps = jest.fn();
jest.mock('./MachineDayGridPicker', () => ({
    __esModule: true,
    default: (props: { gridWeekStart: Dayjs; todayIndex: number }) => {
        mockPickerProps(props);
        return null;
    },
}));

jest.mock('@/services/ProductionPlanService', () => ({
    ProductionPlanService: { getProductionPlanById: jest.fn() },
}));

const row: MonitorRowVM = {
    productionPlanId: 'plan-1',
    code: 'PP-001',
    name: 'Vỏ bình nước',
    machineId: 'machine-1',
    machineCode: 'PR09',
    spaceName: 'Line 1',
    moldCode: 'MOLD-01',
    plannedQuantity: 500,
    actualQuantity: 480,
    status: 'PARTIAL',
    sequenceNo: 1,
    hasActiveChild: false,
    updatedAt: null,
};

const openDeferGrid = async (businessDate?: string) => {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <IncidentConfirmModal
                open
                row={row}
                molds={[]}
                moldOptions={[]}
                currentMoldId="mold-1"
                businessDate={businessDate}
                onClose={jest.fn()}
                onDone={jest.fn()}
            />
        </QueryClientProvider>
    );
    await userEvent.click(await screen.findByText('productionPlan.monitor.incident.option2Title'));
    const props = mockPickerProps.mock.calls.at(-1)?.[0];
    return {
        weekStart: props.gridWeekStart.format('YYYY-MM-DD'),
        todayIndex: props.todayIndex,
    };
};

beforeEach(() => {
    jest.clearAllMocks();
    (ProductionPlanService.getProductionPlanById as jest.Mock).mockResolvedValue({
        actualQuantity: 480,
    });
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval'] });
    jest.setSystemTime(new Date('2026-12-22T00:05:00'));
});

afterEach(() => {
    jest.useRealTimers();
});

describe('IncidentConfirmModal — lưới dời theo ngày sản xuất', () => {
    it('00:05 thứ 3 22/12 nhưng ngày sản xuất là thứ 2 21/12: lưới lấy thứ 2 làm hôm nay', async () => {
        await expect(openDeferGrid('2026-12-21')).resolves.toEqual({
            weekStart: '2026-12-21',
            todayIndex: 0,
        });
    });

    it('ngày sản xuất chủ nhật 27/12 lúc đồng hồ đã sang thứ 2 28/12: vẫn ở tuần của 27/12', async () => {
        jest.setSystemTime(new Date('2026-12-28T00:05:00'));
        await expect(openDeferGrid('2026-12-27')).resolves.toEqual({
            weekStart: '2026-12-21',
            todayIndex: 6,
        });
    });

    it('chưa có ngày sản xuất thì dùng ngày theo đồng hồ như trước', async () => {
        await expect(openDeferGrid()).resolves.toEqual({
            weekStart: '2026-12-21',
            todayIndex: 1,
        });
    });
});
