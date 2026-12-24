const mockRequestJson = jest.fn();

jest.mock('../NetworkService', () => ({
    NetworkService: { requestJson: (...args: unknown[]) => mockRequestJson(...args) },
}));

import { DowntimeService } from '../DowntimeService';

const BASE = '/api/downtime/v1/machines';
const PRESET = { filterId: 4, shiftFilterId: 1 };
const RANGE = { startDate: '2026-12-21', endDate: '2026-12-21', filterId: 1 };
const lastRequest = () => mockRequestJson.mock.calls[0][0];

describe('DowntimeService', () => {
    beforeEach(() => {
        mockRequestJson.mockReset();
        mockRequestJson.mockResolvedValue({ result: {} });
    });

    it('danh sách máy theo bộ lọc gửi ca bằng shiftFilterId và bỏ tham số trống', async () => {
        await DowntimeService.getMachines({ period: PRESET, spaceId: 2, keyword: '  ', page: 0 });

        expect(lastRequest()).toMatchObject({ method: 'GET', url: `${BASE}/byFilter` });
        expect(lastRequest().data).toEqual({ filterId: 4, shiftFilterId: 1, spaceId: 2, page: 0 });
    });

    it('danh sách máy theo khoảng ngày gửi ca bằng filterId, không chọn ca thì không gửi', async () => {
        await DowntimeService.getMachines({
            period: { ...RANGE, filterId: null },
            keyword: ' PR14 ',
        });

        expect(lastRequest().url).toBe(`${BASE}/byDateRange`);
        expect(lastRequest().data).toEqual({
            startDate: '2026-12-21',
            endDate: '2026-12-21',
            keyword: 'PR14',
        });
    });

    it.each([
        ['byFilter', PRESET],
        ['byDateRange', RANGE],
    ])('log trạng thái và sự cố của máy theo %s giữ nguyên bộ lọc', async (path, period) => {
        await DowntimeService.getMachineStatusLogs({
            machineId: 'm1',
            period,
            page: 1,
            size: 10,
            sort: 'startTime,asc',
        });
        expect(lastRequest().url).toBe(`${BASE}/${path}/m1/statusLogs`);
        expect(lastRequest().data).toEqual({ ...period, page: 1, size: 10, sort: 'startTime,asc' });

        mockRequestJson.mockClear();
        await DowntimeService.getMachineIncidents({ machineId: 'm1', period, page: 0, size: 10 });
        expect(lastRequest().url).toBe(`${BASE}/${path}/m1/incidents`);
        expect(lastRequest().data).toEqual({ ...period, page: 0, size: 10 });
    });
});
