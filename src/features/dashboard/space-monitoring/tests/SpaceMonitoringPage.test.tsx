import React from 'react';
import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

const mockGetSpaceOverview = jest.fn();
const mockSubscribe = jest.fn();
const mockWebSocket = { wsService: { subscribe: mockSubscribe }, isConnected: true };
const mockSearchParams = new URLSearchParams('factoryId=1');
const mockRouter = { replace: jest.fn(), push: jest.fn() };
const mockTranslation = {
    t: (key: string) => key,
    i18n: { language: 'vi', exists: () => true },
};

jest.mock('react-i18next', () => ({ useTranslation: () => mockTranslation }));
jest.mock('next/navigation', () => ({
    useRouter: () => mockRouter,
    useSearchParams: () => mockSearchParams,
}));
jest.mock('@/contexts/WebSocketContext', () => ({ useWebSocketContext: () => mockWebSocket }));
jest.mock('@/hooks/usePageTitle', () => ({ usePageTitle: jest.fn() }));
jest.mock('@/components/shared/header/ResponsivePageHeader', () => () => null);
jest.mock('@/components/shared/filters/TimeFilterPopover', () => () => null);
jest.mock('@/services/ExcelExportService', () => ({ ExcelExportService: {} }));
jest.mock('@/services/IndustryFilterService', () => ({
    IndustryFilterService: {
        getIndustryFiltersForPicking: async () => [
            { filterId: 10, category: 'PERIOD', periodCode: 'TODAY' },
            { filterId: 20, category: 'SHIFT' },
        ],
    },
}));
jest.mock('@/services', () => ({
    SpaceService: {
        getSpacesByLevelWithChildren: async () => [{ spaceId: 1, spaceName: 'F1' }],
        getSpaceOverview: (...args: unknown[]) => mockGetSpaceOverview(...args),
    },
}));
jest.mock('@/stores', () => jest.requireActual('@/stores/FactoryOverviewStore'));
jest.mock('@/features/dashboard/space-monitoring', () => ({
    FactoryStatsCards: (props: { shiftSplit?: unknown; totalRunSeconds: number }) => (
        <div data-testid="cards">
            {JSON.stringify({ total: props.totalRunSeconds, split: props.shiftSplit ?? null })}
        </div>
    ),
    SpaceOverviewGrid: () => null,
}));

import { reducer, factoryOverviewActions } from '@/stores/FactoryOverviewStore';
import SpaceMonitoringPage from '@/app/(dashboard)/admin/space-monitoring/page';

const createOverview = (inShift: number, outside: number) => ({
    spaceId: 1,
    spaceCode: 'F1',
    spaceName: 'F1',
    children: [],
    machineChildren: [
        {
            machineId: 'm1',
            currentStatus: 'RUNTIME',
            runtimeByStatus: { RUNTIME: inShift + outside },
            plannedRuntimeByStatus: { RUNTIME: inShift },
            unplannedRuntimeByStatus: outside ? { RUNTIME: outside } : {},
        },
        { machineId: 'm2', currentStatus: 'RUNTIME', runtimeByStatus: {} },
    ],
});

const readCards = () => JSON.parse(screen.getByTestId('cards').textContent ?? '{}');

const advance = (ms: number) =>
    act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
    });

const renderPage = async (periodFilterId = 10, shiftFilterId: number | null = null) => {
    const store = configureStore({ reducer: { factoryOverview: reducer } });
    store.dispatch(factoryOverviewActions.setSelectedTimePeriod(periodFilterId));
    store.dispatch(factoryOverviewActions.setSelectedShiftFilterId(shiftFilterId));
    render(
        <Provider store={store}>
            <SpaceMonitoringPage />
        </Provider>
    );
    await advance(0);
};

const sendStatus = (machineId: string, data: Record<string, unknown>) => {
    const call = mockSubscribe.mock.calls.find(
        ([topic]) => topic === `/topic/machines/status/${machineId}`
    );
    call![1]({ type: 'DATA', payload: { machineId, data } });
};

const backfillFrame = {
    newStatus: 'ERROR',
    newStatusStartTime: '2026-12-17T09:50:00',
    previousLog: null,
};

describe('Trang giám sát khu vực - phần trong ca và phát sinh', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: () => ({
                matches: false,
                addListener: jest.fn(),
                removeListener: jest.fn(),
                addEventListener: jest.fn(),
                removeEventListener: jest.fn(),
            }),
        });
        mockSubscribe.mockReset().mockReturnValue(jest.fn());
        mockGetSpaceOverview.mockReset().mockResolvedValue(createOverview(7200, 3600));
    });

    afterEach(() => jest.useRealTimers());

    it('xem cả ngày thì hiện phần trong ca và phát sinh', async () => {
        await renderPage();

        expect(readCards().total).toBe(10800);
        expect(readCards().split.inShift.runtime).toBe(7200);
        expect(readCards().split.outsideShift.runtime).toBe(3600);
    });

    it('lọc kèm một ca thì ẩn phần tách', async () => {
        await renderPage(10, 20);

        expect(readCards().total).toBe(10800);
        expect(readCards().split).toBeNull();
    });

    it('ca là bộ lọc chính thì cũng ẩn phần tách', async () => {
        await renderPage(20);

        expect(readCards().split).toBeNull();
    });

    it('bản tin không có previousLog thì đổi trạng thái và tải lại theo bộ lọc đang chọn', async () => {
        await renderPage(10, 20);
        const updateSpaceData = jest.spyOn(factoryOverviewActions, 'updateSpaceData');
        mockGetSpaceOverview.mockClear().mockResolvedValue(createOverview(5000, 0));

        sendStatus('m1', backfillFrame);
        await advance(300);

        expect(updateSpaceData.mock.calls[0][0].machineChildren[0]).toMatchObject({
            currentStatus: 'ERROR',
            currentStatusStartTime: '2026-12-17T09:50:00',
        });
        updateSpaceData.mockRestore();
        expect(mockGetSpaceOverview).toHaveBeenCalledTimes(1);
        expect(mockGetSpaceOverview).toHaveBeenCalledWith(1, 10, 20);
        expect(readCards().total).toBe(5000);
    });

    it('nhiều máy nhận bản tin gửi bù cùng lúc chỉ tải lại một lần', async () => {
        await renderPage();
        mockGetSpaceOverview.mockClear();

        sendStatus('m1', backfillFrame);
        sendStatus('m2', backfillFrame);
        await advance(5000);

        expect(mockGetSpaceOverview).toHaveBeenCalledTimes(1);
    });

    it('bản tin realtime có previousLog vẫn cộng dồn và không tải lại', async () => {
        await renderPage();
        mockGetSpaceOverview.mockClear();

        sendStatus('m1', {
            newStatus: 'IDLE',
            newStatusStartTime: '2026-12-17T10:01:00',
            previousLog: {
                startTime: '2026-12-17T10:00:00',
                endTime: '2026-12-17T10:01:00',
                logStatus: 'RUNTIME',
            },
        });
        await advance(5000);

        expect(readCards().total).toBe(10860);
        expect(mockGetSpaceOverview).not.toHaveBeenCalled();
    });

    it('bản tin chỉ đổi chế độ máy thì không tải lại', async () => {
        await renderPage();
        mockGetSpaceOverview.mockClear();

        sendStatus('m1', { newStatus: null, previousLog: null, mode: 'AUTO' });
        await advance(5000);

        expect(mockGetSpaceOverview).not.toHaveBeenCalled();
    });
});
