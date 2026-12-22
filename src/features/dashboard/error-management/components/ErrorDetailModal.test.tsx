import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MachineIncidentDetail } from '@/types/MachineIncident';
import { ErrorDetailModal } from './ErrorDetailModal';

const mockGetIncidentDetail = jest.fn();
const mockHandleError = jest.fn();

jest.mock('react-i18next', () => {
    const t = (key: string, values?: { total?: number }) =>
        values?.total ? `${key}:${values.total}` : key;
    return { useTranslation: () => ({ t }) };
});
jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: mockHandleError }),
}));
jest.mock('@/services/MachineIncidentService', () => ({
    MachineIncidentService: { getIncidentDetail: (id: string) => mockGetIncidentDetail(id) },
}));

const groupIncidents = [
    { machineIncidentId: 'a', incidentCode: 'CODE_A', startTime: '2026-12-18T15:40:00' },
    { machineIncidentId: 'b', incidentCode: 'CODE_B', startTime: '2026-12-18T16:20:00' },
];

const detail = (id: string, overrides = {}) =>
    ({
        machineIncidentId: id,
        incidentCode: `CODE_${id.toUpperCase()}`,
        status: 'IN_PROGRESS',
        startTime: '2026-12-18T15:40:00',
        endTime: null,
        durationMinutes: null,
        rootCause: `Nguyên nhân ${id}`,
        groupIncidents,
        ...overrides,
    }) as unknown as MachineIncidentDetail;

const renderModal = (incident: MachineIncidentDetail) => {
    const onEdit = jest.fn();
    render(<ErrorDetailModal open incident={incident} onClose={jest.fn()} onEdit={onEdit} />);
    return { onEdit };
};

describe('ErrorDetailModal', () => {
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

    beforeEach(() => {
        mockHandleError.mockReset();
        mockGetIncidentDetail.mockImplementation((id: string) => Promise.resolve(detail(id)));
    });

    it('chuyển sang sự cố khác cùng lần dừng và sửa đúng sự cố đang xem', async () => {
        const { onEdit } = renderModal(detail('a'));
        expect(
            await screen.findByText('errorManagement.drawer.groupIncidents:2')
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'CODE_B' }));
        expect(await screen.findByText('Nguyên nhân b')).toBeInTheDocument();

        fireEvent.click(screen.getByText('errorManagement.table.edit'));
        expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ machineIncidentId: 'b' }));
    });

    it('không tải được sự cố khác thì báo lỗi và giữ sự cố ban đầu', async () => {
        mockGetIncidentDetail.mockImplementation((id: string) =>
            id === 'b' ? Promise.reject(new Error('lỗi')) : Promise.resolve(detail(id))
        );
        renderModal(detail('a'));
        fireEvent.click(await screen.findByRole('button', { name: 'CODE_B' }));

        await waitFor(() => expect(mockHandleError).toHaveBeenCalledTimes(1));
        expect(await screen.findByText('Nguyên nhân a')).toBeInTheDocument();
    });

    it('sự cố đã hủy hiện đúng nhãn và không có nút sửa', async () => {
        const cancelled = detail('a', { status: 'CANCELLED' });
        mockGetIncidentDetail.mockResolvedValue(cancelled);
        renderModal(cancelled);

        expect(await screen.findByText('errorManagement.statuses.CANCELLED')).toBeInTheDocument();
        expect(screen.queryByText('errorManagement.table.edit')).not.toBeInTheDocument();
        expect(screen.queryByText('errorManagement.table.ongoingBadge')).not.toBeInTheDocument();
    });
});
