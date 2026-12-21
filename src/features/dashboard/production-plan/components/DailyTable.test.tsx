import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import DailyTable from './DailyTable';
import type { MachineGroupVM, PlanRowVM } from './types';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('./ProductDetailModal', () => ({
    __esModule: true,
    default: () => null,
}));

const makeRow = (overrides: Partial<PlanRowVM> = {}): PlanRowVM => ({
    rowKey: 'plan-1',
    productionPlanId: 'plan-1',
    planIdsByDay: ['plan-1', null, null, null, null, null, null],
    code: 'PP-001',
    name: 'Vỏ bình nước',
    moldCode: 'MOLD-01',
    schedule: [500, 0, 0, 0, 0, 0, 0],
    actualQuantity: null,
    status: 'PENDING',
    sequence: 1,
    sequenceNo: 20,
    hasActiveChild: false,
    isDeleted: false,
    ...overrides,
});

const makeGroups = (row: PlanRowVM): MachineGroupVM[] => [
    {
        machineId: 'machine-1',
        machineCode: 'PR09',
        machineName: 'Máy PR09',
        spaceName: 'Line 1',
        products: [row],
    },
];

const renderTable = (row: PlanRowVM, props: { canContinue?: boolean } = {}) => {
    const handlers = {
        onEdit: jest.fn(),
        onDelete: jest.fn(),
        onRestore: jest.fn(),
        onReorder: jest.fn(),
        onTransferOpen: jest.fn(),
        onTerminateOpen: jest.fn(),
        onContinue: jest.fn().mockResolvedValue(undefined),
    };
    render(
        <DailyTable
            groups={makeGroups(row)}
            todayIndex={0}
            dateLabel="Thứ 2 - 21/12"
            machineFilter=""
            canContinue={props.canContinue ?? true}
            {...handlers}
        />
    );
    return handlers;
};

const rowOf = (code: string) => screen.getByText(code).closest('tr') as HTMLElement;

const actionButton = (row: HTMLElement, icon: string) =>
    row.querySelector(`.anticon-${icon}`)?.closest('button') ?? null;

describe('DailyTable — cột Seq máy', () => {
    it('hiển thị sequenceNo của kế hoạch', () => {
        renderTable(makeRow({ sequenceNo: 21 }));
        expect(rowOf('PP-001')).toHaveTextContent('21');
    });

    it('sequenceNo null hiển thị gạch ngang', () => {
        renderTable(makeRow({ sequenceNo: null, status: 'PARTIAL', actualQuantity: 500 }));
        expect(rowOf('PP-001')).toHaveTextContent('—');
    });
});

describe('DailyTable — nút theo trạng thái', () => {
    it('PENDING: sửa, xóa, di chuyển, kết thúc và kéo thả sắp xếp', async () => {
        const handlers = renderTable(makeRow());
        const row = rowOf('PP-001');

        expect(actionButton(row, 'edit')).toBeEnabled();
        expect(actionButton(row, 'delete')).toBeEnabled();
        expect(actionButton(row, 'swap')).toBeEnabled();
        expect(actionButton(row, 'holder')).toBeInTheDocument();

        await userEvent.click(actionButton(row, 'stop')!);
        expect(handlers.onTerminateOpen).toHaveBeenCalledWith(
            expect.objectContaining({ machineId: 'machine-1', row: expect.any(Object) })
        );
    });

    it.each(['RUNNING', 'PAUSE'] as const)(
        '%s: không có kết thúc, di chuyển, kéo thả; sửa / xóa bị khoá',
        (status) => {
            renderTable(makeRow({ status, actualQuantity: 100 }));
            const row = rowOf('PP-001');

            expect(actionButton(row, 'edit')).toBeDisabled();
            expect(actionButton(row, 'delete')).toBeDisabled();
            expect(actionButton(row, 'stop')).toBeNull();
            expect(actionButton(row, 'swap')).toBeNull();
            expect(actionButton(row, 'holder')).toBeNull();
        }
    );

    it('PARTIAL còn thiếu, chưa có kế hoạch con: Dời mở modal, Chạy tiếp hỏi xác nhận rồi gọi API', async () => {
        const user = userEvent.setup();
        const handlers = renderTable(makeRow({ status: 'PARTIAL', actualQuantity: 480 }));
        const row = rowOf('PP-001');

        expect(actionButton(row, 'edit')).toBeNull();
        expect(actionButton(row, 'stop')).toBeNull();
        expect(actionButton(row, 'holder')).toBeNull();

        await user.click(actionButton(row, 'swap')!);
        expect(handlers.onTransferOpen).toHaveBeenCalledTimes(1);

        await user.click(actionButton(row, 'play-circle')!);
        expect(await screen.findByText('productionPlan.continue.confirmTitle')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'productionPlan.actions.continue' }));
        await waitFor(() => expect(handlers.onContinue).toHaveBeenCalledTimes(1));
        expect(handlers.onContinue).toHaveBeenCalledWith(
            expect.objectContaining({ machineId: 'machine-1' })
        );
    });

    it('PARTIAL đã có kế hoạch con: khoá Dời và Chạy tiếp', () => {
        renderTable(makeRow({ status: 'PARTIAL', actualQuantity: 480, hasActiveChild: true }));
        const row = rowOf('PP-001');

        expect(actionButton(row, 'swap')).toBeDisabled();
        expect(actionButton(row, 'play-circle')).toBeDisabled();
    });

    it('PARTIAL không có quyền continue: chỉ còn Dời', () => {
        renderTable(makeRow({ status: 'PARTIAL', actualQuantity: 480 }), { canContinue: false });
        const row = rowOf('PP-001');

        expect(actionButton(row, 'swap')).toBeEnabled();
        expect(actionButton(row, 'play-circle')).toBeNull();
    });

    it('PARTIAL đã đủ số lượng: chỉ còn xem lịch sử', () => {
        renderTable(makeRow({ status: 'PARTIAL', actualQuantity: 500 }));
        const row = rowOf('PP-001');

        expect(actionButton(row, 'swap')).toBeNull();
        expect(actionButton(row, 'play-circle')).toBeNull();
        expect(actionButton(row, 'history')).toBeInTheDocument();
    });
});
