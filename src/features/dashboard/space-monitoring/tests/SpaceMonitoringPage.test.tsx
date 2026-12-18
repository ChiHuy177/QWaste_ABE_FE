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

const readCards = () => JSON.parse(screen.getByTestId('cards').textContent ?? '{}');

const renderPage = async (periodFilterId = 10, shiftFilterId: number | null = null) => {
    const store = configureStore({ reducer: { factoryOverview: reducer } });
    store.dispatch(factoryOverviewActions.setSelectedTimePeriod(periodFilterId));
    store.dispatch(factoryOverviewActions.setSelectedShiftFilterId(shiftFilterId));
    render(
        <Provider store={store}>
            <SpaceMonitoringPage />
        </Provider>
    );
    await act(async () => {
        await jest.advanceTimersByTimeAsync(0);
    });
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
});
