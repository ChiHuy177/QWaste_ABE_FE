const mockRequestJson = jest.fn();

jest.mock('../NetworkService', () => ({
    NetworkService: { requestJson: (...args: unknown[]) => mockRequestJson(...args) },
}));

import { MachineService } from '../MachineService';

const paging = { machineId: 'm1', page: 0, size: 20, sort: 'startTime,desc' as const };
const calledUrl = () => new URL(mockRequestJson.mock.calls[0][0].url, 'http://localhost');

describe('MachineService.getMachineStatusLogs', () => {
    beforeEach(() => {
        mockRequestJson.mockReset();
        mockRequestJson.mockResolvedValue({ result: { content: [] } });
    });

    it('kỳ có sẵn gọi byFilter và bỏ qua ca khi không chọn', async () => {
        await MachineService.getMachineStatusLogs({
            ...paging,
            period: { filterId: 4, shiftFilterId: null },
        });

        expect(calledUrl().pathname).toBe('/api/machines/monitoring/v1/statusLogs/byFilter/m1');
        expect(Object.fromEntries(calledUrl().searchParams)).toEqual({
            filterId: '4',
            page: '0',
            size: '20',
            sort: 'startTime,desc',
        });
    });

    it('kỳ có sẵn kèm ca gửi shiftFilterId', async () => {
        await MachineService.getMachineStatusLogs({
            ...paging,
            period: { filterId: 4, shiftFilterId: 1 },
        });

        expect(calledUrl().searchParams.get('shiftFilterId')).toBe('1');
    });

    it('khoảng ngày gọi byDateRange và gửi ca bằng filterId', async () => {
        await MachineService.getMachineStatusLogs({
            ...paging,
            period: { startDate: '2026-12-21', endDate: '2026-12-21', filterId: 1 },
        });

        expect(calledUrl().pathname).toBe('/api/machines/monitoring/v1/statusLogs/byDateRange/m1');
        expect(Object.fromEntries(calledUrl().searchParams)).toMatchObject({
            startDate: '2026-12-21',
            endDate: '2026-12-21',
            filterId: '1',
        });
    });
});
