import { configureStore } from '@reduxjs/toolkit';
import { errorManagementActions, reducer } from './ErrorManagementStore';
import { AppDispatch } from './configureStore';

const mockGetIncidents = jest.fn();

jest.mock('@/services/MachineIncidentService', () => ({
    MachineIncidentService: { getIncidents: (params: unknown) => mockGetIncidents(params) },
}));
jest.mock('@/services/IndustryFilterService', () => ({ IndustryFilterService: {} }));
jest.mock('@/components/shared/filters/TimeFilterPopover', () => ({}));

describe('ErrorManagementStore - lọc theo máy', () => {
    it('lọc theo máy từ thông báo thì bỏ các bộ lọc cũ và về trang đầu', async () => {
        mockGetIncidents.mockResolvedValue({ page: { content: [] } });
        const store = configureStore({ reducer: { errorManagement: reducer } });
        const dispatch = store.dispatch as unknown as AppDispatch;
        dispatch(errorManagementActions.setStatusFilter('RESOLVED'));
        dispatch(errorManagementActions.setSearchTerm('PR01'));
        dispatch(errorManagementActions.setPage(3));

        await dispatch(errorManagementActions.updateMachineFilterAndFetch('machine-1'));

        expect(mockGetIncidents).toHaveBeenLastCalledWith(
            expect.objectContaining({
                machineId: 'machine-1',
                status: undefined,
                search: undefined,
                page: 0,
            })
        );
    });

    it('vào lại trang không có máy thì giữ nguyên bộ lọc đang dùng', async () => {
        mockGetIncidents.mockResolvedValue({ page: { content: [] } });
        const store = configureStore({ reducer: { errorManagement: reducer } });
        const dispatch = store.dispatch as unknown as AppDispatch;
        dispatch(errorManagementActions.setStatusFilter('CANCELLED'));

        await dispatch(errorManagementActions.updateMachineFilterAndFetch(undefined));

        expect(mockGetIncidents).toHaveBeenLastCalledWith(
            expect.objectContaining({ machineId: undefined, status: 'CANCELLED' })
        );
    });
});
