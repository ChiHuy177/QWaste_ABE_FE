import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { FormFieldConfig } from '@/components/shared/FormModal/types';
import type { MachineIncidentDetail } from '@/types/MachineIncident';
import { CreateOrEditErrorModal } from './CreateOrEditErrorModal';

const mockGetIncidentDetail = jest.fn();
const mockGetMolds = jest.fn();
const mockHandleError = jest.fn();

jest.mock('react-i18next', () => {
    const t = (key: string, values?: { code?: string }) =>
        values?.code ? `${key}:${values.code}` : key;
    return { useTranslation: () => ({ t }) };
});
jest.mock('@/services/MachineIncidentService', () => ({
    MachineIncidentService: { getIncidentDetail: (id: string) => mockGetIncidentDetail(id) },
}));
jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: mockHandleError }),
}));
jest.mock('@/services/MoldService', () => ({
    MoldService: { getMoldsForPicking: () => mockGetMolds() },
}));
jest.mock('@/components/shared/FormModal', () => {
    const { Input, Select } = jest.requireActual('antd');
    return {
        renderField: (field: FormFieldConfig) => {
            if (field.type === 'custom') return field.renderCustom?.(field.name);
            if (field.type === 'select')
                return <Select options={field.options} disabled={field.disabled} />;
            return <Input.TextArea disabled={field.disabled} />;
        },
    };
});

const baseIncident = {
    machineIncidentId: 'incident-1',
    incidentCode: '2026_1218_04',
    machineCode: 'PR09',
    status: 'IN_PROGRESS',
    startTime: '2026-12-18T15:40:00',
    endTime: null,
    durationMinutes: null,
    errorType: null,
    moldId: null,
    moldCode: null,
    rootCause: null,
    resolution: null,
    copiedFrom: { errorType: null, rootCause: null, resolution: null },
    groupIncidents: [],
} as unknown as MachineIncidentDetail;

const renderModal = async (overrides: Partial<MachineIncidentDetail> = {}) => {
    const incident = { ...baseIncident, ...overrides };
    mockGetIncidentDetail.mockResolvedValue(incident);
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
        <QueryClientProvider
            client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
            <CreateOrEditErrorModal
                open
                incident={incident}
                onCancel={jest.fn()}
                onSubmit={onSubmit}
            />
        </QueryClientProvider>
    );
    const submit = screen.getByText('errorManagement.modal.submit').closest('button')!;
    await waitFor(() => expect(submit).not.toBeDisabled());
    return { onSubmit, submit };
};

describe('CreateOrEditErrorModal', () => {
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
        global.MessageChannel = class {
            port1: { onmessage: (() => void) | null } = { onmessage: null };
            port2 = { postMessage: () => setTimeout(() => this.port1.onmessage?.(), 0) };
        } as unknown as typeof MessageChannel;
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockGetMolds.mockResolvedValue([]);
    });

    it('lưu được khi máy đang dừng và mọi ô trống, gửi đủ 4 ô là null', async () => {
        const { onSubmit, submit } = await renderModal();
        fireEvent.click(submit);

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith({
                errorType: null,
                moldId: null,
                rootCause: null,
                resolution: null,
            })
        );
        expect(mockGetMolds).not.toHaveBeenCalled();
    });

    it('khuôn đã vô hiệu hoá vẫn hiện mã và vẫn được gửi lại', async () => {
        const { onSubmit, submit } = await renderModal({
            errorType: 'MOLD',
            moldId: 'mold-old',
            moldCode: 'K-0123',
            rootCause: 'Kẹt phôi',
        });
        expect(await screen.findByText('K-0123')).toBeInTheDocument();
        fireEvent.click(submit);

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith({
                errorType: 'MOLD',
                moldId: 'mold-old',
                rootCause: 'Kẹt phôi',
                resolution: null,
            })
        );
    });

    it('đổi sang lỗi máy thì xoá khuôn đã chọn', async () => {
        const { onSubmit, submit } = await renderModal({
            errorType: 'MOLD',
            moldId: 'mold-old',
            moldCode: 'K-0123',
        });
        fireEvent.mouseDown(screen.getAllByRole('combobox')[0]);
        fireEvent.click(await screen.findByTitle('errorManagement.errorTypes.MACHINE'));
        await waitFor(() => expect(screen.queryByText('K-0123')).not.toBeInTheDocument());
        fireEvent.click(submit);

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ errorType: 'MACHINE', moldId: null })
            )
        );
    });

    it('chọn lỗi khuôn mà chưa chọn khuôn thì báo lỗi và không lưu', async () => {
        const { onSubmit, submit } = await renderModal({ errorType: 'MOLD' });
        fireEvent.click(submit);

        expect(await screen.findByText('errorManagement.modal.moldRequired')).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('không tải được danh sách khuôn thì báo lỗi', async () => {
        mockGetMolds.mockRejectedValue(new Error('lỗi'));
        await renderModal({ errorType: 'MOLD' });

        await waitFor(() =>
            expect(mockHandleError).toHaveBeenCalledWith(expect.any(Error), {
                fallbackKey: 'errorManagement.modal.moldLoadError',
            })
        );
    });

    it('hiện mã sự cố nguồn ở ô được tự điền', async () => {
        await renderModal({
            rootCause: 'Kẹt phôi',
            copiedFrom: { errorType: null, rootCause: '2026_1218_03', resolution: null },
        });
        expect(
            await screen.findByText('errorManagement.modal.copiedFrom:2026_1218_03')
        ).toBeInTheDocument();
    });

    it('máy đang dừng thì hiện nhãn đang diễn ra', async () => {
        await renderModal();
        expect(screen.getByText('errorManagement.table.ongoingBadge')).toBeInTheDocument();
        expect(
            screen.queryByText('errorManagement.table.waitingUpdateBadge')
        ).not.toBeInTheDocument();
    });

    it('máy đã chạy lại nhưng chưa nhập nguyên nhân thì hiện nhãn chờ cập nhật', async () => {
        await renderModal({ endTime: '2026-12-18T16:20:00', durationMinutes: 40 });
        expect(screen.getByText('errorManagement.table.waitingUpdateBadge')).toBeInTheDocument();
        expect(screen.queryByText('errorManagement.table.ongoingBadge')).not.toBeInTheDocument();
    });

    it('sự cố đã hủy chỉ xem, ẩn nút lưu', async () => {
        const { submit } = await renderModal({ status: 'CANCELLED' });
        expect(submit).not.toBeVisible();
        expect(screen.getByText('errorManagement.statuses.CANCELLED')).toBeInTheDocument();
    });
});
