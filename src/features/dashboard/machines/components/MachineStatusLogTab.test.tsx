import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MachineService } from '@/services/MachineService';
import type { MachineOverview, MachineStatusLogPeriod } from '@/types/Machine';
import MachineStatusLogTab from './MachineStatusLogTab';
import MachineTimelineModal from './MachineTimelineModal';

jest.mock('react-i18next', () => {
    const t = (key: string, options?: Record<string, unknown>) =>
        options && typeof options === 'object'
            ? `${key} ${options.total} ${options.page}/${options.totalPages}`
            : key;
    return { useTranslation: () => ({ t }) };
});

const mockHandleError = jest.fn();
jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: mockHandleError }),
}));

const mockCan = jest.fn();
jest.mock('@/contexts/AbilityContext', () => ({ useAbility: () => ({ can: mockCan }) }));

jest.mock('@/services/MachineService', () => ({
    MachineService: { getMachineStatusLogs: jest.fn() },
}));

const getLogs = MachineService.getMachineStatusLogs as jest.Mock;
const lastParams = () => getLogs.mock.calls[getLogs.mock.calls.length - 1][0];

const PRESET: MachineStatusLogPeriod = { filterId: 4, shiftFilterId: null };

const setup = (ui: React.ReactElement) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(ui, {
        wrapper: ({ children }) => (
            <QueryClientProvider client={client}>{children}</QueryClientProvider>
        ),
    });
};

const machine = {
    machineId: 'm1',
    machineCode: 'PR14',
    machineName: 'PR14',
    currentStatus: 'RUNTIME',
    runtimeByStatus: { RUNTIME: 3600 },
} as unknown as MachineOverview;

const popup = (period?: MachineStatusLogPeriod) => (
    <MachineTimelineModal open onClose={jest.fn()} machine={machine} statusLogPeriod={period} />
);

describe('Tab log trạng thái máy', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        getLogs.mockResolvedValue({
            content: [
                { status: 'ERROR', startTime: '2026-12-22T09:20:00.290859', endTime: null },
                {
                    status: 'IDLE',
                    startTime: '2026-12-17T15:17:44',
                    endTime: '2026-12-17T15:17:44',
                },
            ],
            pageNumber: 0,
            pageSize: 20,
            totalElements: 166,
            totalPages: 9,
        });
    });

    it('hiện trạng thái, giờ tới giây, đang diễn ra và tổng số dòng', async () => {
        setup(<MachineStatusLogTab machineId="m1" period={PRESET} />);

        expect(await screen.findByText('22/12/2026 09:20:00')).toBeInTheDocument();
        expect(screen.getAllByText('17/12/2026 15:17:44')).toHaveLength(2);
        expect(screen.getByText('productionOverview.statusLog.status.ERROR')).toBeInTheDocument();
        expect(screen.getByText('productionOverview.statusLog.status.IDLE')).toBeInTheDocument();
        expect(screen.getByText('productionOverview.statusLog.ongoing')).toBeInTheDocument();
        expect(screen.getByText('productionOverview.statusLog.total 166 1/9')).toBeInTheDocument();
        expect(getLogs).toHaveBeenCalledTimes(1);
        expect(lastParams()).toEqual({
            machineId: 'm1',
            period: { filterId: 4, shiftFilterId: null },
            page: 0,
            size: 20,
            sort: 'startTime,desc',
        });
    });

    it('đổi chiều sắp xếp hoặc đổi kỳ thì về trang đầu', async () => {
        const user = userEvent.setup();
        const { rerender } = setup(<MachineStatusLogTab machineId="m1" period={PRESET} />);
        await screen.findByText('22/12/2026 09:20:00');

        await user.click(screen.getByTitle('3'));
        await waitFor(() => expect(lastParams().page).toBe(2));

        await user.click(screen.getByRole('columnheader', { name: /columns.startTime/ }));
        await waitFor(() => expect(lastParams()).toMatchObject({ page: 0, sort: 'startTime,asc' }));

        await user.click(screen.getByRole('columnheader', { name: /columns.startTime/ }));
        await user.click(screen.getByTitle('2'));
        await waitFor(() =>
            expect(lastParams()).toMatchObject({ page: 1, sort: 'startTime,desc' })
        );

        getLogs.mockClear();
        rerender(
            <MachineStatusLogTab
                machineId="m1"
                period={{ startDate: '2026-12-01', endDate: '2026-12-22', filterId: null }}
            />
        );
        await waitFor(() => expect(getLogs).toHaveBeenCalledTimes(1));
        expect(lastParams()).toMatchObject({
            page: 0,
            period: { startDate: '2026-12-01', endDate: '2026-12-22', filterId: null },
        });
    });

    it('API lỗi thì báo theo message của backend', async () => {
        const error = new Error('Bad request');
        getLogs.mockRejectedValue(error);
        setup(<MachineStatusLogTab machineId="m1" period={PRESET} />);

        await waitFor(() =>
            expect(mockHandleError).toHaveBeenCalledWith(error, {
                fallbackKey: 'productionOverview.statusLog.loadError',
                showServerMessageStatuses: [400, 404],
            })
        );
    });

    it('lỗi 403 để thông báo chung của app xử lý, không báo lặp', async () => {
        getLogs.mockRejectedValue({ response: { status: 403 } });
        setup(<MachineStatusLogTab machineId="m1" period={PRESET} />);

        await waitFor(() => expect(getLogs).toHaveBeenCalledTimes(1));
        await waitFor(() =>
            expect(document.querySelector('.ant-spin-spinning')).not.toBeInTheDocument()
        );
        expect(mockHandleError).not.toHaveBeenCalled();
    });

    it('không có quyền thì không thấy tab và không gọi API', () => {
        mockCan.mockReturnValue(false);
        setup(popup(PRESET));

        expect(screen.queryByRole('tab')).not.toBeInTheDocument();
        expect(screen.getByText('machineManagement.timeline.statistics')).toBeInTheDocument();
        expect(getLogs).not.toHaveBeenCalled();
        expect(mockCan).toHaveBeenCalledWith('view', 'machine_status_log');
    });

    it('có quyền thì chỉ gọi API khi mở tab', async () => {
        mockCan.mockReturnValue(true);
        setup(popup(PRESET));
        expect(screen.getByText('machineManagement.timeline.statistics')).toBeInTheDocument();
        expect(getLogs).not.toHaveBeenCalled();

        await userEvent.click(
            screen.getByRole('tab', { name: 'productionOverview.statusLog.tab' })
        );
        await waitFor(() => expect(getLogs).toHaveBeenCalledTimes(1));
        expect(lastParams()).toMatchObject({ machineId: 'm1', period: PRESET });
    });

    it('đóng popup rồi mở lại thì về tab Tổng quan', async () => {
        mockCan.mockReturnValue(true);
        const { rerender } = setup(popup(PRESET));
        await userEvent.click(
            screen.getByRole('tab', { name: 'productionOverview.statusLog.tab' })
        );
        await waitFor(() => expect(getLogs).toHaveBeenCalledTimes(1));

        rerender(<MachineTimelineModal open={false} onClose={jest.fn()} machine={null} />);
        await waitFor(() => expect(screen.queryByRole('tab')).not.toBeInTheDocument());
        rerender(popup(PRESET));

        expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(
            'productionOverview.statusLog.overviewTab'
        );
    });

    it('trang không truyền kỳ đang xem thì popup giữ như cũ, không có tab', () => {
        mockCan.mockReturnValue(true);
        setup(popup());

        expect(screen.queryByRole('tab')).not.toBeInTheDocument();
        expect(screen.getByText('machineManagement.timeline.statistics')).toBeInTheDocument();
    });
});
