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
    ],
});

const statusFrame = {
    type: 'DATA',
    payload: {
        machineId: 'm1',
        data: {
            newStatus: 'IDLE',
            previousLog: {
                logStatus: 'RUNTIME',
                startTime: '2026-12-18T08:00:00',
                endTime: '2026-12-18T09:00:00',
            },
        },
    },
};

const readCards = () => JSON.parse(screen.getByTestId('cards').textContent ?? '{}');

const renderPage = async (shiftFilterId: number | null = null) => {
    const store = configureStore({ reducer: { factoryOverview: reducer } });
    store.dispatch(factoryOverviewActions.setSelectedTimePeriod(10));
    store.dispatch(factoryOverviewActions.setSelectedShiftFilterId(shiftFilterId));
    const view = render(
        <Provider store={store}>
            <SpaceMonitoringPage />
        </Provider>
    );
    await act(async () => {
        await jest.advanceTimersByTimeAsync(0);
    });
    mockGetSpaceOverview.mockClear();
    return view;
};

const sendFrame = async () => {
    const onMessage = mockSubscribe.mock.calls[0][1];
    await act(async () => {
        onMessage(statusFrame);
        await jest.advanceTimersByTimeAsync(300);
    });
};

const advance = (ms: number) =>
    act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
    });

describe('Trang giám sát khu vực - phần trong ca theo WebSocket', () => {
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
        mockGetSpaceOverview.mockReset().mockResolvedValue(createOverview(3600, 0));
    });

    afterEach(() => jest.useRealTimers());

    it('nhiều frame chỉ gọi lại overview một lần và phần tách khớp lại với tổng', async () => {
        await renderPage();
        mockGetSpaceOverview.mockResolvedValue(createOverview(7200, 3600));

        await sendFrame();
        await sendFrame();
        expect(mockGetSpaceOverview).not.toHaveBeenCalled();

        await advance(30000);

        expect(mockGetSpaceOverview).toHaveBeenCalledTimes(1);
        expect(mockGetSpaceOverview).toHaveBeenCalledWith(1, 10, undefined);
        expect(readCards().total).toBe(10800);
        expect(readCards().split.inShift.runtime).toBe(7200);
        expect(readCards().split.outsideShift.runtime).toBe(3600);
    });

    it('đang lọc theo ca thì ẩn phần tách và không gọi lại overview', async () => {
        await renderPage(20);
        expect(readCards().split).toBeNull();

        await sendFrame();
        await advance(60000);

        expect(mockGetSpaceOverview).not.toHaveBeenCalled();
    });

    it('rời trang thì hủy lần gọi lại đang chờ', async () => {
        const { unmount } = await renderPage();
        await sendFrame();

        unmount();
        await advance(60000);

        expect(mockGetSpaceOverview).not.toHaveBeenCalled();
    });
});
