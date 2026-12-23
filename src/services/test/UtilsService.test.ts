const mockRequestJson = jest.fn();

jest.mock('../NetworkService', () => ({
    NetworkService: { requestJson: (...args: unknown[]) => mockRequestJson(...args) },
}));

import { UtilsService } from '../UtilsService';

describe('UtilsService.getCurrentBusinessDay', () => {
    beforeEach(() => mockRequestJson.mockReset());

    it('gọi GET businessDays/current không tham số và trả ngày sản xuất hiện tại', async () => {
        const result = {
            businessDate: '2027-01-02',
            startTime: '2027-01-02T06:00:00',
            endTime: '2027-01-03T06:00:00',
        };
        mockRequestJson.mockResolvedValue({ code: 200, result });

        await expect(UtilsService.getCurrentBusinessDay()).resolves.toEqual(result);
        expect(mockRequestJson).toHaveBeenCalledWith({
            method: 'GET',
            url: '/api/utils/v1/businessDays/current',
        });
    });

    it('lỗi cấu hình (913 / 901) được trả về caller để hiện message', async () => {
        const error = new Error('WORK_CALENDAR_NOT_FOUND');
        mockRequestJson.mockRejectedValue(error);

        await expect(UtilsService.getCurrentBusinessDay()).rejects.toBe(error);
    });
});
