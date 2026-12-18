import { configureStore } from '@reduxjs/toolkit';
import { SpaceOverview } from '@/types/Space';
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

const createSpace = (spaceName: string) =>
    ({
        spaceId: 1,
        spaceCode: 'F1',
        spaceName,
        children: [],
        machineChildren: [],
    }) as SpaceOverview;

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

    it('tải ngầm thất bại thì giữ dữ liệu cũ, không báo lỗi và không bật loading', async () => {
        const store = createTestStore();
        const current = createSpace('Hiện tại');
        store.dispatch(factoryOverviewActions.setSpaceData(current));
        mockGetSpaceOverview.mockRejectedValue(createError(500, 'raw'));

        const request = store.dispatch(
            factoryOverviewActions.fetchSpaceOverview(1, 2, undefined, { silent: true })
        );
        expect(store.getState().factoryOverview.isLoading).toBe(false);
        await request;

        expect(store.getState().factoryOverview.spaceData).toEqual(current);
        expect(store.getState().factoryOverview.error).toBeNull();
    });

    it('bỏ kết quả tải ngầm về sau khi người dùng đã đổi bộ lọc', async () => {
        const store = createTestStore();
        let resolveSilent: (space: SpaceOverview) => void = () => {};
        mockGetSpaceOverview
            .mockReturnValueOnce(new Promise((resolve) => (resolveSilent = resolve)))
            .mockResolvedValueOnce(createSpace('Bộ lọc mới'));

        const silentRequest = store.dispatch(
            factoryOverviewActions.fetchSpaceOverview(1, 2, undefined, { silent: true })
        );
        await store.dispatch(factoryOverviewActions.fetchSpaceOverview(1, 3));
        resolveSilent(createSpace('Bộ lọc cũ'));
        await silentRequest;

        expect(store.getState().factoryOverview.spaceData?.spaceName).toBe('Bộ lọc mới');
    });
});
