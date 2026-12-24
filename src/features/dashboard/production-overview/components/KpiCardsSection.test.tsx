import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { KpiCardsSection } from './KpiCardsSection';
import { KpiSummaryData } from '@/types/ProductionOverview';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: { count?: number }) =>
            typeof options?.count === 'number' ? `${key} ${options.count}` : key,
    }),
}));

const renderCards = (oee: Partial<KpiSummaryData['oee']>, incidentCount?: number) =>
    render(
        <KpiCardsSection
            data={{
                oee: {
                    current: 88.2,
                    target: 85,
                    yesterdayDiff: 1.5,
                    statusTag: 'nhãn trạng thái',
                    ...oee,
                },
                downtimeMinutes: { current: 10 },
                incidentCount,
                runtimeSeconds: 3600,
                yieldRate: { current: 90, targetText: '' },
                actualProduction: { current: 100, target: 120, unit: 'sp' },
            }}
        />
    );

const NO_PLANNED_TIME = 'productionOverview.kpi.noPlannedWorkingTime';
const VS_YESTERDAY = 'productionOverview.kpi.vsYesterday';

describe('KpiCardsSection - hiệu suất', () => {
    beforeAll(() => {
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
    });

    it('không có giờ làm việc kế hoạch thì hiện gạch ngang kèm lý do, không có nhãn trạng thái', () => {
        renderCards({ current: null, yesterdayDiff: null, noPlannedWorkingTime: true });

        expect(screen.getByText('—')).toBeInTheDocument();
        expect(screen.getByText(NO_PLANNED_TIME)).toBeInTheDocument();
        expect(screen.queryByText('nhãn trạng thái')).not.toBeInTheDocument();
        expect(screen.queryByText(VS_YESTERDAY)).not.toBeInTheDocument();
    });

    it('chưa tải được hiệu suất thì chỉ hiện gạch ngang, không nêu lý do', () => {
        renderCards({ current: null, yesterdayDiff: null });

        expect(screen.getByText('—')).toBeInTheDocument();
        expect(screen.queryByText(NO_PLANNED_TIME)).not.toBeInTheDocument();
    });

    it('hiệu suất bằng 0 thật thì vẫn hiện 0 và nhãn trạng thái', () => {
        renderCards({ current: 0, yesterdayDiff: 0 });

        expect(screen.getByText('0')).toBeInTheDocument();
        expect(screen.getByText('nhãn trạng thái')).toBeInTheDocument();
        expect(screen.getByText('+0%')).toBeInTheDocument();
    });

    it('thẻ dừng máy hiện số sự cố, kể cả 0; chưa có dữ liệu thì không hiện', () => {
        const { unmount } = renderCards({}, 0);
        expect(screen.getByText('productionOverview.kpi.incidentCount 0')).toBeInTheDocument();
        unmount();

        renderCards({});
        expect(screen.queryByText(/kpi.incidentCount/)).not.toBeInTheDocument();
    });

    it('không có kỳ so sánh thì chỉ ẩn phần so sánh', () => {
        renderCards({ yesterdayDiff: null });

        expect(screen.getByText('88.2')).toBeInTheDocument();
        expect(screen.getByText('nhãn trạng thái')).toBeInTheDocument();
        expect(screen.queryByText(VS_YESTERDAY)).not.toBeInTheDocument();
    });
});
