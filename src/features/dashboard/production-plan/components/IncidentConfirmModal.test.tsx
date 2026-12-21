import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import IncidentConfirmModal from './IncidentConfirmModal';
import { ProductionPlanService } from '@/services/ProductionPlanService';
import { productionPlanQueryKeys } from '../hooks/queryKeys';
import type { MonitorRowVM } from './types';
import type { ProductionPlanDailyMachineGroup } from '@/types/ProductionPlan';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

const mockToastSuccess = jest.fn();
jest.mock('sonner', () => ({
    toast: { success: (...args: unknown[]) => mockToastSuccess(...args) },
}));

const mockHandleError = jest.fn();
jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: mockHandleError }),
}));

let mockAllowed: string[] = [];
jest.mock('@/hooks/usePermissionCheck', () => ({
    usePermissionCheck: () => ({ can: (action: string) => mockAllowed.includes(action) }),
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

jest.mock('@/services/ProductionPlanService', () => ({
    ProductionPlanService: {
        getProductionPlanById: jest.fn(),
        continueProductionPlan: jest.fn(),
        terminateProductionPlan: jest.fn(),
        deferProductionPlan: jest.fn(),
        pauseProductionPlan: jest.fn(),
        completeProductionPlan: jest.fn(),
    },
}));

const service = ProductionPlanService as jest.Mocked<typeof ProductionPlanService>;

const makeRow = (overrides: Partial<MonitorRowVM> = {}): MonitorRowVM => ({
    productionPlanId: 'plan-1',
    code: 'PP-001',
    name: 'Vỏ bình nước',
    machineId: 'machine-1',
    machineCode: 'MC-01',
    spaceName: 'Line 1',
    moldCode: 'MOLD-01',
    plannedQuantity: 500,
    actualQuantity: 480,
    status: 'PARTIAL',
    sequenceNo: 20,
    hasActiveChild: false,
    updatedAt: null,
    ...overrides,
});

const renderModal = (row: MonitorRowVM, queryClient = new QueryClient()) => {
    const onDone = jest.fn();
    const onClose = jest.fn();
    render(
        <QueryClientProvider client={queryClient}>
            <IncidentConfirmModal
                open
                row={row}
                molds={[]}
                moldOptions={[]}
                currentMoldId="mold-1"
                onClose={onClose}
                onDone={onDone}
            />
        </QueryClientProvider>
    );
    return { onDone, onClose };
};

const OPTION = {
    terminate: 'productionPlan.monitor.incident.option1Title',
    defer: 'productionPlan.monitor.incident.option2Title',
    pause: 'productionPlan.monitor.incident.option3Title',
    continue: 'productionPlan.monitor.incident.option4Title',
};

const confirmButton = () =>
    screen.getByRole('button', { name: 'productionPlan.monitor.incident.confirm' });

beforeEach(() => {
    jest.clearAllMocks();
    mockAllowed = ['incident', 'continue'];
    service.getProductionPlanById.mockResolvedValue({ actualQuantity: 480 } as never);
});

describe('IncidentConfirmModal — lựa chọn theo trạng thái và quyền', () => {
    it('PARTIAL đủ quyền: hiện Dời và Chạy tiếp, không hiện Kết thúc / Tạm dừng', async () => {
        renderModal(makeRow());

        expect(await screen.findByText(OPTION.defer)).toBeInTheDocument();
        expect(screen.getByText(OPTION.continue)).toBeInTheDocument();
        expect(screen.queryByText(OPTION.terminate)).not.toBeInTheDocument();
        expect(screen.queryByText(OPTION.pause)).not.toBeInTheDocument();
    });

    it('PARTIAL thiếu quyền continue: chỉ còn Dời', async () => {
        mockAllowed = ['incident'];
        renderModal(makeRow());

        expect(await screen.findByText(OPTION.defer)).toBeInTheDocument();
        expect(screen.queryByText(OPTION.continue)).not.toBeInTheDocument();
    });

    it('PARTIAL chỉ có quyền continue: chỉ còn Chạy tiếp, chọn sẵn và bấm xác nhận được ngay', async () => {
        mockAllowed = ['continue'];
        renderModal(makeRow());

        expect(await screen.findByText(OPTION.continue)).toBeInTheDocument();
        expect(screen.queryByText(OPTION.defer)).not.toBeInTheDocument();
        await waitFor(() => expect(confirmButton()).toBeEnabled());
    });

    it('PENDING: chỉ có Kết thúc', async () => {
        renderModal(makeRow({ status: 'PENDING', actualQuantity: null }));

        expect(await screen.findByText(OPTION.terminate)).toBeInTheDocument();
        expect(screen.queryByText(OPTION.defer)).not.toBeInTheDocument();
        expect(screen.queryByText(OPTION.continue)).not.toBeInTheDocument();
    });

    it('PAUSE: chỉ có Tạm dừng, không có Dời / Chạy tiếp / Kết thúc', async () => {
        service.getProductionPlanById.mockResolvedValue({ actualQuantity: 100 } as never);
        renderModal(makeRow({ status: 'PAUSE', actualQuantity: 100 }));

        expect(await screen.findByText(OPTION.pause)).toBeInTheDocument();
        expect(screen.queryByText(OPTION.defer)).not.toBeInTheDocument();
        expect(screen.queryByText(OPTION.continue)).not.toBeInTheDocument();
        expect(screen.queryByText(OPTION.terminate)).not.toBeInTheDocument();
    });
});

describe('IncidentConfirmModal — Chạy tiếp', () => {
    it('gọi continue, khoá nút kế hoạch gốc trong cache ngay từ response và đóng modal', async () => {
        const queryClient = new QueryClient();
        const dailyKey = productionPlanQueryKeys.daily('2026-12-21');
        const groups = [
            {
                machineId: 'machine-1',
                machineCode: 'MC-01',
                productionPlans: [{ productionPlanId: 'plan-1', hasActiveChild: false }],
            },
        ] as unknown as ProductionPlanDailyMachineGroup[];
        queryClient.setQueryData(dailyKey, { kind: 'daily', content: groups });
        service.continueProductionPlan.mockResolvedValue({
            originalProductionPlan: { productionPlanId: 'plan-1', hasActiveChild: true },
            carryOverProductionPlan: { productionPlanId: 'plan-2', hasActiveChild: false },
        } as never);

        const user = userEvent.setup();
        const { onDone, onClose } = renderModal(makeRow(), queryClient);
        await user.click(await screen.findByText(OPTION.continue));
        await user.click(confirmButton());

        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(service.continueProductionPlan).toHaveBeenCalledWith('plan-1');
        expect(onDone).toHaveBeenCalled();
        expect(mockToastSuccess).toHaveBeenCalledWith('productionPlan.continue.success');
        const cached = queryClient.getQueryData<{ content: ProductionPlanDailyMachineGroup[] }>(
            dailyKey
        );
        expect(cached?.content[0].productionPlans[0].hasActiveChild).toBe(true);
    });

    it('lỗi 1224 (đã có kế hoạch con): hiện message backend và giữ modal mở', async () => {
        const error = new Error('PRODUCTION_PLAN_HAS_ACTIVE_CHILD');
        service.continueProductionPlan.mockRejectedValue(error);

        const user = userEvent.setup();
        const { onDone, onClose } = renderModal(makeRow());
        await user.click(await screen.findByText(OPTION.continue));
        await user.click(confirmButton());

        await waitFor(() =>
            expect(mockHandleError).toHaveBeenCalledWith(
                error,
                expect.objectContaining({ showServerMessageStatuses: [400] })
            )
        );
        expect(onClose).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
    });
});
