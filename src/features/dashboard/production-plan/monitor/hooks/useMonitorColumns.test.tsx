import React from 'react';
import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Collapse } from 'antd';
import { useMonitorColumns } from './useMonitorColumns';
import { useMonitorGroups } from './useMonitorGroups';
import type { MonitorRowVM } from '../../components/types';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('@/stores/ProductionPlanMonitorStore', () => ({
    productionPlanMonitorActions: { setSearchText: jest.fn(), setActiveKeys: jest.fn() },
}));

jest.mock('@/stores/hook', () => ({
    useAppDispatch: () => jest.fn(),
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ productionPlanMonitor: { searchText: '', activeKeys: ['COMPLETE'] } }),
}));

const baseRow: MonitorRowVM = {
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
    sequenceNo: null,
    hasActiveChild: false,
    updatedAt: null,
};

function CompleteGroup({ products }: { products: MonitorRowVM[] }) {
    const { statConfigs, grouped, groupedFlatRows } = useMonitorGroups({ products });
    const { collapseItems } = useMonitorColumns({
        statConfigs,
        grouped,
        groupedFlatRows,
        loading: false,
        onOpenIncident: jest.fn(),
        onSelectRow: jest.fn(),
    });
    return <Collapse activeKey={['COMPLETE']} items={collapseItems} />;
}

describe('useMonitorColumns — nhóm Hoàn thành ở tab Danh sách', () => {
    it('hiện cột sản lượng thực tế cho kế hoạch PARTIAL', () => {
        render(<CompleteGroup products={[baseRow]} />);

        expect(
            screen.getAllByText('productionPlan.table.headers.actualPieces').length
        ).toBeGreaterThan(0);
        const row = screen.getByText('PP-001').closest('tr') as HTMLElement;
        expect(within(row).getByText((480).toLocaleString('vi-VN'))).toBeInTheDocument();
    });

    it('kế hoạch PARTIAL vẫn có nút Dời / Chạy tiếp cạnh cột sản lượng', () => {
        render(<CompleteGroup products={[baseRow]} />);

        const row = screen.getByText('PP-001').closest('tr') as HTMLElement;
        expect(within(row).getByText('productionPlan.monitor.followUpButton')).toBeInTheDocument();
    });

    it('kế hoạch COMPLETE cũng hiện sản lượng thực tế', () => {
        render(
            <CompleteGroup products={[{ ...baseRow, status: 'COMPLETE', actualQuantity: 520 }]} />
        );

        const row = screen.getByText('PP-001').closest('tr') as HTMLElement;
        expect(within(row).getByText((520).toLocaleString('vi-VN'))).toBeInTheDocument();
    });
});
