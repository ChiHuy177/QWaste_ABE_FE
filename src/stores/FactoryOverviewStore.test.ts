import { configureStore } from '@reduxjs/toolkit';
import type { AppDispatch } from './configureStore';

const mockGetSpaceOverview = jest.fn();

jest.mock('@/services', () => ({
    SpaceService: { getSpaceOverview: (...args: unknown[]) => mockGetSpaceOverview(...args) },
}));

import { reducer, factoryOverviewActions } from './FactoryOverviewStore';

const createTestStore = () => {
    const store = configureStore({ reducer: { factoryOverview: reducer } });
    return { getState: store.getState, dispatch: store.dispatch as AppDispatch };
};

const createError = (status: number, message: string) => ({
    response: { status, data: { message } },
});

describe('FactoryOverviewStore', () => {
    beforeEach(() => {
        mockGetSpaceOverview.mockReset();
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    const loadError = async (error: unknown) => {
        const store = createTestStore();
        mockGetSpaceOverview.mockRejectedValue(error);
        await store.dispatch(factoryOverviewActions.fetchSpaceOverview(1, 2));
        return store.getState().factoryOverview.error;
    };

    it.each([401, 403])('bỏ qua lỗi %s vì đã có xử lý chung', async (status) => {
        expect(await loadError(createError(status, 'raw'))).toBeNull();
    });

    it('lỗi 400 giữ message của backend', async () => {
        expect(await loadError(createError(400, 'Ca không thuộc mẫu ca'))).toBe(
            'Ca không thuộc mẫu ca'
        );
    });

    it('lỗi 500 dùng message chuẩn thay vì chữ thô của backend', async () => {
        expect(await loadError(createError(500, 'NullPointerException'))).toBe(
            'common.server.serverError'
        );
    });

    it('lỗi mạng dùng fallback', async () => {
        expect(await loadError(new Error('Network Error'))).toBe('common.errors.fetchFailed');
    });
});
