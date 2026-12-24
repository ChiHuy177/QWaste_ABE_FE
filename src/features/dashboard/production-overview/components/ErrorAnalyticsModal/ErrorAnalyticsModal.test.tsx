import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DowntimeService } from '@/services/DowntimeService';
import { ErrorAnalyticsModal, type ErrorAnalyticsModalProps } from './ErrorAnalyticsModal';
import { formatSecondsToDuration } from './errorAnalyticsUtils';

jest.mock('react-i18next', () => {
    const t = (key: string, options?: Record<string, unknown>) =>
        options && typeof options === 'object' ? `${key} ${Object.values(options).join(' ')}` : key;
    return { useTranslation: () => ({ t }) };
});

const mockHandleError = jest.fn();
jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: mockHandleError }),
}));
jest.mock('@/stores/hook', () => ({ useAppSelector: () => undefined }));
jest.mock('@/services/SpaceService', () => ({
    SpaceService: {
        getSpacesByLevelWithChildren: jest.fn().mockResolvedValue([]),
        getAllSpacesTree: jest.fn().mockResolvedValue([]),
    },
}));
jest.mock('@/services/DowntimeService', () => ({
    DowntimeService: {
        getMachines: jest.fn(),
        getMachineStatusLogs: jest.fn(),
        getMachineIncidents: jest.fn(),
    },
}));

const getMachines = DowntimeService.getMachines as jest.Mock;
const getLogs = DowntimeService.getMachineStatusLogs as jest.Mock;
const getIncidents = DowntimeService.getMachineIncidents as jest.Mock;

const MODAL = 'productionOverview.downtimeModal';
const PERIOD = { filterId: 4, shiftFilterId: 1 };
const PR14 = {
    machineId: 'm14',
    machineCode: 'PR14',
    machineName: 'Press 14',
    location: 'Line 1 - Workshop 2 - Factory A',
    totalDowntimeSeconds: 5520,
    totalIncidents: 2,
};
const PR09 = {
    ...PR14,
    machineId: 'm09',
    machineCode: 'PR09',
    machineName: 'Press 09',
    totalDowntimeSeconds: 0,
    totalIncidents: 1,
};
const pageOf = (content: unknown[], totalElements = content.length) => ({
    content,
    totalElements,
});
const LOG = {
    status: 'ERROR',
    startTime: '2026-12-22T14:00:00',
    endTime: '2026-12-22T14:45:00',
    durationSeconds: 2700,
    continuedFrom: null,
    continuedTo: null,
    ongoing: false,
};

const setup = (props: Partial<ErrorAnalyticsModalProps> = {}) => {
    const client = new QueryClient();
    return render(
        <QueryClientProvider client={client}>
            <ErrorAnalyticsModal
                isOpen
                onClose={jest.fn()}
                spaceId={2}
                period={PERIOD}
                periodLabel="Hôm nay • Ca 1"
                {...props}
            />
        </QueryClientProvider>
    );
};

describe('Popup phân tích thời gian', () => {
    beforeAll(() => {
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: (query: string) => ({
                matches: query.includes('min-width'),
                addListener: jest.fn(),
                removeListener: jest.fn(),
                addEventListener: jest.fn(),
                removeEventListener: jest.fn(),
            }),
        });
        const original = window.getComputedStyle.bind(window);
        jest.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) =>
            original(element)
        );
    });

    beforeEach(() => {
        jest.clearAllMocks();
        getMachines.mockResolvedValue({
            totalAffectedMachines: 2,
            totalDowntimeSeconds: 5520,
            page: pageOf([PR14, PR09]),
        });
        getLogs.mockImplementation(({ machineId }) =>
            Promise.resolve({
                machineInfo: machineId === 'm09' ? PR09 : PR14,
                page: pageOf(machineId === 'm09' ? [] : [LOG], machineId === 'm09' ? 0 : 25),
            })
        );
        getIncidents.mockResolvedValue({
            machineInfo: PR14,
            page: pageOf([
                {
                    incidentCode: '2026_1222_03',
                    startTime: '2026-12-22T21:30:00',
                    endTime: null,
                    rootCause: null,
                    durationMinutes: 30,
                    formattedDuration: '30m',
                },
            ]),
        });
    });

    it('mở từ thẻ xưởng: gửi đúng bộ lọc kèm ca, mặc định tab Log trạng thái', async () => {
        setup();

        expect(await screen.findByText('22/12/2026 14:00:00')).toBeInTheDocument();
        expect(getMachines).toHaveBeenCalledWith(
            expect.objectContaining({ period: PERIOD, spaceId: 2 })
        );
        expect(getLogs).toHaveBeenCalledWith({
            machineId: 'm14',
            period: PERIOD,
            page: 0,
            size: 10,
            sort: 'startTime,desc',
        });
        expect(getIncidents).not.toHaveBeenCalled();
        expect(screen.getByText(`${MODAL}.totalMachinesBadge 2`)).toBeInTheDocument();
        expect(screen.getByText(`${MODAL}.totalDowntime 1h 32m`)).toBeInTheDocument();
        expect(screen.getByText(/Hôm nay • Ca 1/)).toBeInTheDocument();
    });

    it('mở từ thẻ một máy: không gọi danh sách, phần đầu lấy từ machineInfo', async () => {
        setup({ machineId: 'm14' });

        expect(await screen.findByText('Press 14')).toBeInTheDocument();
        expect(screen.getByText(`${MODAL}.totalErrorTime 1h 32m`)).toBeInTheDocument();
        expect(screen.queryByText(`${MODAL}.deviceList`)).not.toBeInTheDocument();
        expect(getMachines).not.toHaveBeenCalled();
    });

    it('chỉ gọi API sự cố khi mở tab Sự cố', async () => {
        setup({ machineId: 'm14' });
        await screen.findByText('Press 14');

        await userEvent.click(screen.getByRole('tab', { name: `${MODAL}.incidentsTab` }));

        expect(await screen.findByText('2026_1222_03')).toBeInTheDocument();
        expect(screen.getByText(`${MODAL}.ongoing`)).toBeInTheDocument();
        expect(screen.getByText(`${MODAL}.unrecordedReason`)).toBeInTheDocument();
        expect(getIncidents).toHaveBeenCalledWith({
            machineId: 'm14',
            period: PERIOD,
            page: 0,
            size: 10,
        });
    });

    it('ghép đủ câu ghi chú và hiện thời lượng 0', async () => {
        getLogs.mockResolvedValue({
            machineInfo: PR14,
            page: pageOf([
                {
                    ...LOG,
                    continuedFrom: '2026-12-22T13:20:00',
                    continuedTo: '2026-12-22T15:40:00',
                },
                { ...LOG, startTime: '2026-12-22T16:00:00', ongoing: true },
                {
                    ...LOG,
                    startTime: '2026-12-22T17:00:00',
                    endTime: null,
                    durationSeconds: 0,
                    ongoing: true,
                },
            ]),
        });
        setup({ machineId: 'm14' });

        const cells = async (start: string) =>
            within((await screen.findByText(start)).closest('tr') as HTMLElement);
        const both = await cells('22/12/2026 14:00:00');
        expect(both.getByText(`${MODAL}.continuedFrom 22/12/2026 13:20:00`)).toBeInTheDocument();
        expect(both.getByText(`${MODAL}.continuedTo 22/12/2026 15:40:00`)).toBeInTheDocument();
        const toNow = await cells('22/12/2026 16:00:00');
        expect(toNow.getByText(`${MODAL}.continuedToNow`)).toBeInTheDocument();
        const open = await cells('22/12/2026 17:00:00');
        expect(open.getByText('productionOverview.statusLog.ongoing')).toBeInTheDocument();
        expect(open.getByText('0m')).toBeInTheDocument();
        expect(open.queryByText(`${MODAL}.continuedToNow`)).not.toBeInTheDocument();
    });

    it('lật trang gọi BE; đổi chiều sắp xếp hoặc đổi máy thì về trang đầu', async () => {
        setup();
        await screen.findByText('22/12/2026 14:00:00');
        const last = () => getLogs.mock.calls[getLogs.mock.calls.length - 1][0];

        await userEvent.click(screen.getByTitle('3'));
        await waitFor(() => expect(last().page).toBe(2));

        await userEvent.click(screen.getByRole('columnheader', { name: /columns.startTime/ }));
        await waitFor(() => expect(last()).toMatchObject({ page: 0, sort: 'startTime,asc' }));

        await userEvent.click(screen.getByTitle('2'));
        await waitFor(() => expect(last().page).toBe(1));

        await userEvent.click(screen.getByText('Press 09'));
        await waitFor(() => expect(last()).toMatchObject({ machineId: 'm09', page: 0 }));
    });

    it('máy 0 giây dừng nhưng có sự cố thì không ghi là hoạt động ổn định', async () => {
        setup({ machineId: 'm09' });

        expect(await screen.findByText('Press 09')).toBeInTheDocument();
        expect(screen.getByText(`${MODAL}.incidentCount 1`)).toBeInTheDocument();
        expect(screen.queryByText(`${MODAL}.operatingNormally`)).not.toBeInTheDocument();
    });

    it('lỗi 400 báo theo message của backend, lỗi 403 không báo lặp', async () => {
        const badRequest = { response: { status: 400, data: { code: 915 } } };
        getLogs.mockRejectedValue(badRequest);
        const { unmount } = setup({ machineId: 'm14' });
        await waitFor(() =>
            expect(mockHandleError).toHaveBeenCalledWith(
                badRequest,
                expect.objectContaining({ showServerMessageStatuses: [400, 404] })
            )
        );
        unmount();

        mockHandleError.mockClear();
        getLogs.mockClear();
        getLogs.mockRejectedValue({ response: { status: 403 } });
        setup({ machineId: 'm14' });
        await waitFor(() => expect(getLogs).toHaveBeenCalledTimes(1));
        await waitFor(() =>
            expect(document.querySelector('.ant-spin-spinning')).not.toBeInTheDocument()
        );
        expect(mockHandleError).not.toHaveBeenCalled();
    });
});

describe('formatSecondsToDuration', () => {
    it.each([
        [0, '0m'],
        [null, '0m'],
        [45, '45s'],
        [90, '1m 30s'],
        [3600, '1h'],
        [5520, '1h 32m'],
    ])('%s giây -> %s', (seconds, expected) => {
        expect(formatSecondsToDuration(seconds)).toBe(expected);
    });
});
